/**
 * BYS Raffle — k6 Load Test
 * Tests the critical user journey under load.
 *
 * Usage:
 *   k6 run load-tests/load-test.js
 *   k6 run --vus 50 --duration 60s load-tests/load-test.js
 *
 * Thresholds (acceptance criteria):
 *   - p95 response time < 500ms
 *   - p99 response time < 1000ms
 *   - Error rate < 1%
 *   - Health check always 200
 */

import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Rate, Trend } from 'k6/metrics';

const BASE = __ENV.BASE_URL || 'http://localhost:3001/api';

// Custom metrics
const errorRate    = new Rate('error_rate');
const apiLatency   = new Trend('api_latency', true);

export const options = {
  stages: [
    { duration: '30s', target: 10  },  // ramp up
    { duration: '60s', target: 50  },  // sustained load
    { duration: '30s', target: 100 },  // peak
    { duration: '30s', target: 0   },  // ramp down
  ],
  thresholds: {
    http_req_duration:        ['p(95)<500', 'p(99)<1000'],
    http_req_failed:          ['rate<0.01'],
    error_rate:               ['rate<0.01'],
    'http_req_duration{name:health}': ['p(95)<100'],
    'http_req_duration{name:raffles}': ['p(95)<300'],
  },
};

const HEADERS = { 'Content-Type': 'application/json' };

export default function () {
  group('Health check', () => {
    const res = http.get(`${BASE}/health`, { tags: { name: 'health' } });
    const ok = check(res, { 'health 200': (r) => r.status === 200 });
    errorRate.add(!ok);
    apiLatency.add(res.timings.duration);
  });

  sleep(0.5);

  group('Public raffles list', () => {
    const res = http.get(`${BASE}/raffles`, { tags: { name: 'raffles' } });
    const ok = check(res, {
      'raffles 200': (r) => r.status === 200,
      'raffles is array': (r) => {
        try { return Array.isArray(JSON.parse(r.body)); } catch { return false; }
      },
    });
    errorRate.add(!ok);
    apiLatency.add(res.timings.duration);
  });

  sleep(0.5);

  group('Arena events', () => {
    const res = http.get(`${BASE}/arena/events`, { tags: { name: 'arena' } });
    const ok = check(res, { 'arena 200': (r) => r.status === 200 });
    errorRate.add(!ok);
    apiLatency.add(res.timings.duration);
  });

  sleep(0.5);

  group('Auth — invalid login (rate limit test)', () => {
    const res = http.post(
      `${BASE}/auth/login`,
      JSON.stringify({ email: 'nonexistent@test.com', password: 'wrongpassword' }),
      { headers: HEADERS, tags: { name: 'auth_login' } },
    );
    // Expect 401 (invalid creds) or 429 (rate limited) — both are correct behaviour
    const ok = check(res, { 'auth rejects invalid': (r) => r.status === 401 || r.status === 429 });
    errorRate.add(!ok);
  });

  sleep(1);
}

export function handleSummary(data) {
  const p95 = data.metrics.http_req_duration?.values?.['p(95)'] ?? 0;
  const p99 = data.metrics.http_req_duration?.values?.['p(99)'] ?? 0;
  const errRate = (data.metrics.http_req_failed?.values?.rate ?? 0) * 100;
  const passed = p95 < 500 && p99 < 1000 && errRate < 1;

  return {
    stdout: `
╔══════════════════════════════════════════════════════╗
║           BYS Load Test Summary                      ║
╠══════════════════════════════════════════════════════╣
║  p95 latency : ${String(p95.toFixed(1)).padStart(8)}ms  (threshold: <500ms)   ║
║  p99 latency : ${String(p99.toFixed(1)).padStart(8)}ms  (threshold: <1000ms)  ║
║  Error rate  : ${String(errRate.toFixed(2)).padStart(8)}%   (threshold: <1%)     ║
╠══════════════════════════════════════════════════════╣
║  Result: ${passed ? '✅ PASSED — meets acceptance criteria  ' : '❌ FAILED — does not meet criteria  '}║
╚══════════════════════════════════════════════════════╝
`,
    'load-tests/results.json': JSON.stringify(data, null, 2),
  };
}
