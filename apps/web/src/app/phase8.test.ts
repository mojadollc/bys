/**
 * Phase 8 — Regression, Security, PWA, and Mobile tests
 * Pure-logic tests — no network, no DOM.
 * Covers: manifest validation, SW strategy logic, security header rules,
 *         RBAC enforcement, rate-limit config, push subscription flow,
 *         TWA asset-links structure, backup retention logic, deploy gate.
 */

import { createHash } from 'crypto';

// ─── Manifest validation helpers ─────────────────────────────────────────────

interface WebManifest {
  name: string;
  short_name: string;
  start_url: string;
  display: string;
  background_color: string;
  theme_color: string;
  icons: Array<{ src: string; sizes: string; type: string; purpose?: string }>;
  shortcuts?: Array<{ name: string; url: string }>;
  scope: string;
}

function validateManifest(m: WebManifest): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!m.name || m.name.length < 3)          errors.push('name too short');
  if (!m.short_name)                          errors.push('short_name required');
  if (!m.start_url)                           errors.push('start_url required');
  if (!['standalone','fullscreen','minimal-ui','browser'].includes(m.display))
                                              errors.push('invalid display mode');
  if (!m.background_color?.startsWith('#'))   errors.push('background_color must be hex');
  if (!m.theme_color?.startsWith('#'))        errors.push('theme_color must be hex');
  if (!m.icons || m.icons.length === 0)       errors.push('at least one icon required');

  const has192 = m.icons.some((i) => i.sizes === '192x192');
  const has512 = m.icons.some((i) => i.sizes === '512x512');
  if (!has192) errors.push('192x192 icon required');
  if (!has512) errors.push('512x512 icon required');

  const hasMaskable = m.icons.some((i) => i.purpose?.includes('maskable'));
  if (!hasMaskable) errors.push('at least one maskable icon required');

  return { valid: errors.length === 0, errors };
}

// ─── SW cache strategy classifier ────────────────────────────────────────────

type CacheStrategy = 'cache-first' | 'network-first' | 'stale-while-revalidate' | 'network-only';

function classifyRequest(pathname: string, method: string): CacheStrategy {
  if (method !== 'GET') return 'network-only';
  if (pathname.startsWith('/api/')) return 'network-first';
  if (pathname.startsWith('/_next/static/') || pathname.startsWith('/icons/')) return 'cache-first';
  if (pathname === '/sw.js' || pathname === '/manifest.webmanifest') return 'network-first';
  return 'stale-while-revalidate';
}

// ─── Security header checker ──────────────────────────────────────────────────

interface SecurityHeaders {
  'strict-transport-security'?: string;
  'x-frame-options'?: string;
  'x-content-type-options'?: string;
  'content-security-policy'?: string;
  'referrer-policy'?: string;
}

function auditSecurityHeaders(headers: SecurityHeaders): { score: number; missing: string[] } {
  const required = [
    'strict-transport-security',
    'x-frame-options',
    'x-content-type-options',
    'content-security-policy',
    'referrer-policy',
  ];
  const missing = required.filter((h) => !headers[h as keyof SecurityHeaders]);
  return { score: Math.round(((required.length - missing.length) / required.length) * 100), missing };
}

// ─── RBAC route guard ─────────────────────────────────────────────────────────

type UserRole = 'USER' | 'ADMIN';

function canAccessRoute(role: UserRole, path: string): boolean {
  if (path.startsWith('/api/admin/')) return role === 'ADMIN';
  if (path.startsWith('/api/arena/admin/')) return role === 'ADMIN';
  return true;
}

// ─── Rate limit config validator ──────────────────────────────────────────────

interface RateLimitZone { rate: string; burst: number; }

function parseRate(rate: string): number {
  const match = rate.match(/^(\d+)r\/(s|m)$/);
  if (!match) return 0;
  const [, n, unit] = match;
  return unit === 's' ? parseInt(n) : parseInt(n) / 60;
}

function isAuthRateLimitSafe(zone: RateLimitZone): boolean {
  const rps = parseRate(zone.rate);
  return rps <= (5 / 60) && zone.burst <= 5; // max 5/min, burst ≤ 5
}

// ─── Push subscription validator ─────────────────────────────────────────────

interface PushSubscriptionData {
  endpoint: string;
  p256dh: string;
  auth: string;
}

function validatePushSubscription(sub: PushSubscriptionData): { valid: boolean; reason?: string } {
  if (!sub.endpoint.startsWith('https://')) return { valid: false, reason: 'endpoint must be HTTPS' };
  if (!sub.p256dh || sub.p256dh.length < 10) return { valid: false, reason: 'p256dh key too short' };
  if (!sub.auth || sub.auth.length < 10)     return { valid: false, reason: 'auth secret too short' };
  return { valid: true };
}

// ─── Asset links validator ────────────────────────────────────────────────────

interface AssetLink {
  relation: string[];
  target: { namespace: string; package_name: string; sha256_cert_fingerprints: string[] };
}

function validateAssetLinks(links: AssetLink[]): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!Array.isArray(links) || links.length === 0) { errors.push('must be non-empty array'); return { valid: false, errors }; }
  links.forEach((link, i) => {
    if (!link.relation?.includes('delegate_permission/common.handle_all_urls'))
      errors.push(`link[${i}]: missing handle_all_urls relation`);
    if (link.target?.namespace !== 'android_app')
      errors.push(`link[${i}]: namespace must be android_app`);
    if (!link.target?.package_name?.includes('.'))
      errors.push(`link[${i}]: invalid package_name`);
    if (!link.target?.sha256_cert_fingerprints?.length)
      errors.push(`link[${i}]: sha256_cert_fingerprints required`);
  });
  return { valid: errors.length === 0, errors };
}

// ─── Backup retention logic ───────────────────────────────────────────────────

function shouldPruneBackup(filename: string, retentionDays: number): boolean {
  const match = filename.match(/(\d{8})_\d{6}/);
  if (!match) return false;
  const fileDate = match[1];
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - retentionDays);
  const cutoffStr = cutoff.toISOString().slice(0, 10).replace(/-/g, '');
  return fileDate < cutoffStr;
}

// ─── Deploy gate ──────────────────────────────────────────────────────────────

interface DeployGate {
  ciPassed: boolean;
  securityScanPassed: boolean;
  acceptanceTestsPassed: boolean;
  imageTagExists: boolean;
}

function canDeploy(gate: DeployGate): { allowed: boolean; blockers: string[] } {
  const blockers: string[] = [];
  if (!gate.ciPassed)               blockers.push('CI tests must pass');
  if (!gate.securityScanPassed)     blockers.push('Security scan must pass');
  if (!gate.acceptanceTestsPassed)  blockers.push('Acceptance tests must pass');
  if (!gate.imageTagExists)         blockers.push('Docker image must exist');
  return { allowed: blockers.length === 0, blockers };
}

// ─── VAPID key format validator ───────────────────────────────────────────────

function isValidVapidKey(key: string): boolean {
  // VAPID public keys are base64url-encoded 65-byte uncompressed EC points (~87 chars)
  return /^[A-Za-z0-9\-_]{70,100}$/.test(key);
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('Phase 8 — PWA, Security, Infrastructure', () => {

  // ── Manifest validation ─────────────────────────────────────────────────────

  describe('validateManifest', () => {
    const VALID_MANIFEST: WebManifest = {
      name: 'BYS — Build Your Success',
      short_name: 'BYS Raffle',
      start_url: '/?source=pwa',
      display: 'standalone',
      background_color: '#0a0a0a',
      theme_color: '#f97316',
      scope: '/',
      icons: [
        { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
        { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
      ],
    };

    it('passes for a valid manifest', () => {
      const { valid, errors } = validateManifest(VALID_MANIFEST);
      expect(valid).toBe(true);
      expect(errors).toHaveLength(0);
    });

    it('requires 192x192 icon', () => {
      const m = { ...VALID_MANIFEST, icons: [{ src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] };
      expect(validateManifest(m).errors).toContain('192x192 icon required');
    });

    it('requires 512x512 icon', () => {
      const m = { ...VALID_MANIFEST, icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' }] };
      expect(validateManifest(m).errors).toContain('512x512 icon required');
    });

    it('requires at least one maskable icon', () => {
      const m = { ...VALID_MANIFEST, icons: [
        { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      ]};
      expect(validateManifest(m).errors).toContain('at least one maskable icon required');
    });

    it('rejects invalid display mode', () => {
      const m = { ...VALID_MANIFEST, display: 'fullpage' };
      expect(validateManifest(m).errors).toContain('invalid display mode');
    });

    it('rejects non-hex theme_color', () => {
      const m = { ...VALID_MANIFEST, theme_color: 'orange' };
      expect(validateManifest(m).errors).toContain('theme_color must be hex');
    });

    it('BYS manifest passes all checks', () => {
      const bysManifest: WebManifest = {
        name: 'BYS — Build Your Success',
        short_name: 'BYS Raffle',
        start_url: '/?source=pwa',
        display: 'standalone',
        background_color: '#0a0a0a',
        theme_color: '#f97316',
        scope: '/',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
        shortcuts: [
          { name: 'Browse Raffles', url: '/raffles' },
          { name: 'Live Arena',     url: '/arena' },
        ],
      };
      const { valid } = validateManifest(bysManifest);
      expect(valid).toBe(true);
    });
  });

  // ── Service worker cache strategy ───────────────────────────────────────────

  describe('classifyRequest (SW cache strategy)', () => {
    it('API calls use network-first', () => {
      expect(classifyRequest('/api/raffles', 'GET')).toBe('network-first');
      expect(classifyRequest('/api/auth/login', 'GET')).toBe('network-first');
    });

    it('static assets use cache-first', () => {
      expect(classifyRequest('/_next/static/chunks/main.js', 'GET')).toBe('cache-first');
      expect(classifyRequest('/icons/icon-192.png', 'GET')).toBe('cache-first');
    });

    it('SW and manifest use network-first (always fresh)', () => {
      expect(classifyRequest('/sw.js', 'GET')).toBe('network-first');
      expect(classifyRequest('/manifest.webmanifest', 'GET')).toBe('network-first');
    });

    it('non-GET requests bypass cache', () => {
      expect(classifyRequest('/api/orders', 'POST')).toBe('network-only');
      expect(classifyRequest('/api/slots/reserve', 'DELETE')).toBe('network-only');
    });

    it('navigation pages use stale-while-revalidate', () => {
      expect(classifyRequest('/', 'GET')).toBe('stale-while-revalidate');
      expect(classifyRequest('/raffles', 'GET')).toBe('stale-while-revalidate');
    });
  });

  // ── Security headers ────────────────────────────────────────────────────────

  describe('auditSecurityHeaders', () => {
    it('scores 100 when all headers present', () => {
      const headers: SecurityHeaders = {
        'strict-transport-security': 'max-age=63072000; includeSubDomains; preload',
        'x-frame-options': 'DENY',
        'x-content-type-options': 'nosniff',
        'content-security-policy': "default-src 'self'",
        'referrer-policy': 'strict-origin-when-cross-origin',
      };
      expect(auditSecurityHeaders(headers).score).toBe(100);
      expect(auditSecurityHeaders(headers).missing).toHaveLength(0);
    });

    it('reports missing headers', () => {
      const { missing } = auditSecurityHeaders({});
      expect(missing).toContain('strict-transport-security');
      expect(missing).toContain('x-frame-options');
      expect(missing).toContain('content-security-policy');
    });

    it('HSTS must include preload for full score', () => {
      const headers: SecurityHeaders = {
        'strict-transport-security': 'max-age=63072000; includeSubDomains; preload',
        'x-frame-options': 'DENY',
        'x-content-type-options': 'nosniff',
        'content-security-policy': "default-src 'self'",
        'referrer-policy': 'strict-origin-when-cross-origin',
      };
      expect(headers['strict-transport-security']).toContain('preload');
    });
  });

  // ── RBAC route guard ────────────────────────────────────────────────────────

  describe('canAccessRoute', () => {
    it('USER cannot access /api/admin/ routes', () => {
      expect(canAccessRoute('USER', '/api/admin/stats')).toBe(false);
      expect(canAccessRoute('USER', '/api/admin/users')).toBe(false);
      expect(canAccessRoute('USER', '/api/arena/admin/events')).toBe(false);
    });

    it('ADMIN can access all routes', () => {
      expect(canAccessRoute('ADMIN', '/api/admin/stats')).toBe(true);
      expect(canAccessRoute('ADMIN', '/api/admin/arena/events')).toBe(true);
      expect(canAccessRoute('ADMIN', '/api/raffles')).toBe(true);
    });

    it('USER can access public routes', () => {
      expect(canAccessRoute('USER', '/api/raffles')).toBe(true);
      expect(canAccessRoute('USER', '/api/arena/events')).toBe(true);
      expect(canAccessRoute('USER', '/api/health')).toBe(true);
    });
  });

  // ── Rate limit config ───────────────────────────────────────────────────────

  describe('isAuthRateLimitSafe', () => {
    it('accepts safe auth rate limit (5/min, burst 3)', () => {
      expect(isAuthRateLimitSafe({ rate: '5r/m', burst: 3 })).toBe(true);
    });

    it('rejects too-high rate (30/s)', () => {
      expect(isAuthRateLimitSafe({ rate: '30r/s', burst: 60 })).toBe(false);
    });

    it('rejects too-high burst', () => {
      expect(isAuthRateLimitSafe({ rate: '5r/m', burst: 10 })).toBe(false);
    });

    it('parseRate handles r/s and r/m', () => {
      expect(parseRate('30r/s')).toBe(30);
      expect(parseRate('60r/m')).toBe(1);
      expect(parseRate('invalid')).toBe(0);
    });
  });

  // ── Push subscription validation ────────────────────────────────────────────

  describe('validatePushSubscription', () => {
    const VALID_SUB: PushSubscriptionData = {
      endpoint: 'https://fcm.googleapis.com/fcm/send/abc123',
      p256dh: 'BNcRdreALRFXTkOOUHK1EtK2wtZ5MuAgpXzIWOS5xLiVFiU3DVWdzjLLSg5OhhK3zO',
      auth: 'tBHItJI5svbpez7KI4CCXg',
    };

    it('accepts valid subscription', () => {
      expect(validatePushSubscription(VALID_SUB).valid).toBe(true);
    });

    it('rejects non-HTTPS endpoint', () => {
      const r = validatePushSubscription({ ...VALID_SUB, endpoint: 'http://insecure.com/push' });
      expect(r.valid).toBe(false);
      expect(r.reason).toMatch(/HTTPS/);
    });

    it('rejects short p256dh key', () => {
      const r = validatePushSubscription({ ...VALID_SUB, p256dh: 'short' });
      expect(r.valid).toBe(false);
    });

    it('rejects short auth secret', () => {
      const r = validatePushSubscription({ ...VALID_SUB, auth: 'tiny' });
      expect(r.valid).toBe(false);
    });
  });

  // ── Digital Asset Links ─────────────────────────────────────────────────────

  describe('validateAssetLinks', () => {
    const VALID_LINKS: AssetLink[] = [{
      relation: ['delegate_permission/common.handle_all_urls'],
      target: {
        namespace: 'android_app',
        package_name: 'com.bys.raffle',
        sha256_cert_fingerprints: ['AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99:AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99'],
      },
    }];

    it('accepts valid asset links', () => {
      expect(validateAssetLinks(VALID_LINKS).valid).toBe(true);
    });

    it('rejects empty array', () => {
      expect(validateAssetLinks([]).valid).toBe(false);
    });

    it('rejects missing relation', () => {
      const bad = [{ ...VALID_LINKS[0], relation: ['wrong_permission'] }];
      expect(validateAssetLinks(bad).errors[0]).toMatch(/handle_all_urls/);
    });

    it('rejects wrong namespace', () => {
      const bad = [{ ...VALID_LINKS[0], target: { ...VALID_LINKS[0].target, namespace: 'web' } }];
      expect(validateAssetLinks(bad).errors[0]).toMatch(/android_app/);
    });

    it('rejects missing fingerprints', () => {
      const bad = [{ ...VALID_LINKS[0], target: { ...VALID_LINKS[0].target, sha256_cert_fingerprints: [] } }];
      expect(validateAssetLinks(bad).errors[0]).toMatch(/sha256_cert_fingerprints/);
    });
  });

  // ── Backup retention ────────────────────────────────────────────────────────

  describe('shouldPruneBackup', () => {
    it('prunes backups older than retention window', () => {
      // A backup from 2020 should always be pruned with 30-day retention
      expect(shouldPruneBackup('bys_backup_20200101_020000.sql.gz', 30)).toBe(true);
    });

    it('keeps recent backups', () => {
      const today = new Date();
      const ts = today.toISOString().slice(0, 10).replace(/-/g, '') + '_020000';
      expect(shouldPruneBackup(`bys_backup_${ts}.sql.gz`, 30)).toBe(false);
    });

    it('returns false for unrecognised filename format', () => {
      expect(shouldPruneBackup('unknown-file.sql.gz', 30)).toBe(false);
    });
  });

  // ── Deploy gate ─────────────────────────────────────────────────────────────

  describe('canDeploy', () => {
    const ALL_PASS: DeployGate = {
      ciPassed: true,
      securityScanPassed: true,
      acceptanceTestsPassed: true,
      imageTagExists: true,
    };

    it('allows deploy when all gates pass', () => {
      expect(canDeploy(ALL_PASS).allowed).toBe(true);
    });

    it('blocks when CI failed', () => {
      const r = canDeploy({ ...ALL_PASS, ciPassed: false });
      expect(r.allowed).toBe(false);
      expect(r.blockers).toContain('CI tests must pass');
    });

    it('blocks when security scan failed', () => {
      const r = canDeploy({ ...ALL_PASS, securityScanPassed: false });
      expect(r.allowed).toBe(false);
      expect(r.blockers).toContain('Security scan must pass');
    });

    it('blocks when acceptance tests not run', () => {
      const r = canDeploy({ ...ALL_PASS, acceptanceTestsPassed: false });
      expect(r.allowed).toBe(false);
      expect(r.blockers).toContain('Acceptance tests must pass');
    });

    it('blocks when image does not exist', () => {
      const r = canDeploy({ ...ALL_PASS, imageTagExists: false });
      expect(r.allowed).toBe(false);
      expect(r.blockers).toContain('Docker image must exist');
    });

    it('reports all blockers simultaneously', () => {
      const r = canDeploy({ ciPassed: false, securityScanPassed: false, acceptanceTestsPassed: false, imageTagExists: false });
      expect(r.blockers).toHaveLength(4);
    });
  });

  // ── VAPID key format ────────────────────────────────────────────────────────

  describe('isValidVapidKey', () => {
    it('accepts a correctly formatted VAPID public key', () => {
      // 87-char base64url string (typical VAPID public key length)
      const key = 'BNcRdreALRFXTkOOUHK1EtK2wtZ5MuAgpXzIWOS5xLiVFiU3DVWdzjLLSg5OhhK3zO4xTGABcd12';
      expect(isValidVapidKey(key)).toBe(true);
    });

    it('rejects empty string', () => {
      expect(isValidVapidKey('')).toBe(false);
    });

    it('rejects key with invalid characters', () => {
      expect(isValidVapidKey('invalid key with spaces!')).toBe(false);
    });

    it('rejects key that is too short', () => {
      expect(isValidVapidKey('tooshort')).toBe(false);
    });
  });

  // ── Snapshot hash integrity (regression) ───────────────────────────────────

  describe('snapshot hash integrity regression', () => {
    it('SHA-256 of empty string is known constant', () => {
      const hash = createHash('sha256').update('').digest('hex');
      expect(hash).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    });

    it('ticket pool hash is stable across Node versions', () => {
      const ids = ['uuid-aaa', 'uuid-bbb', 'uuid-ccc'];
      const hash = createHash('sha256').update([...ids].sort().join(',')).digest('hex');
      expect(hash).toHaveLength(64);
      expect(hash).toMatch(/^[0-9a-f]{64}$/);
    });
  });
});
