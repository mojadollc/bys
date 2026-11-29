# BYS Phase 8 — Acceptance Checklist

> **Production readiness is NOT claimed until every item below is checked.**
> This document must be signed off by the technical lead and legal representative before go-live.

---

## 1. Automated Test Gates

| Suite | Command | Required Result |
|---|---|---|
| Unit + Integration | `npm run test` | ✅ All suites pass, 0 failures |
| TypeScript | `npx tsc --noEmit` (api + web) | ✅ 0 errors |
| Lint | `npm run lint` | ✅ 0 errors |
| Security scan | `trivy fs .` | ✅ 0 CRITICAL/HIGH unfixed |
| Load test | `k6 run load-tests/load-test.js` | ✅ p95 < 500ms, error rate < 1% |

**Current status: ⏳ Pending production environment**

---

## 2. PWA Checklist

- [ ] `manifest.webmanifest` served with `Content-Type: application/manifest+json`
- [ ] Service worker registers successfully in Chrome DevTools → Application
- [ ] Offline fallback page (`/offline`) loads when network is disconnected
- [ ] Install prompt appears on Android Chrome after 2+ visits
- [ ] App installs to home screen and launches in standalone mode
- [ ] Push notification permission prompt works
- [ ] Lighthouse PWA score ≥ 90
- [ ] All icon sizes present and non-placeholder (run `node scripts/generate-icons.js` with `sharp` installed)

---

## 3. Android TWA Checklist

- [ ] `/.well-known/assetlinks.json` returns 200 with correct `sha256_cert_fingerprints`
- [ ] Bubblewrap build succeeds: `npx @bubblewrap/cli build`
- [ ] APK installs on Android 7+ (minSdkVersion 21)
- [ ] App opens in TWA mode (no browser chrome visible)
- [ ] Digital Asset Links verified via: `https://digitalassetlinks.googleapis.com/v1/statements:list?source.web.site=https://bys.com&relation=delegate_permission/common.handle_all_urls`
- [ ] App Bundle uploaded to Google Play internal testing track
- [ ] Play Store listing reviewed and approved

**TWA build commands:**
```bash
# Install Bubblewrap CLI
npm install -g @bubblewrap/cli

# Initialise from manifest (first time)
bubblewrap init --manifest https://bys.com/manifest.webmanifest

# Build AAB (Android App Bundle)
bubblewrap build

# Output: app-release-bundle.aab (upload to Play Console)
```

---

## 4. Infrastructure Checklist

- [ ] SSL certificate installed at `/infra/certs/fullchain.pem` and `privkey.pem`
- [ ] `docker-compose.prod.yml` starts all services healthy
- [ ] Nginx serves HTTPS on port 443, redirects HTTP → HTTPS
- [ ] All security headers present (verify with https://securityheaders.com)
- [ ] Rate limiting active (test: `ab -n 100 -c 10 https://bys.com/api/auth/login`)
- [ ] Redis password set in production `.env`
- [ ] PostgreSQL not exposed on public network interface
- [ ] Backup script runs successfully: `./scripts/backup.sh`
- [ ] Restore script tested on staging: `./scripts/restore.sh <backup_file>`
- [ ] Monitoring stack running: Prometheus scraping all targets, Grafana dashboards loaded

---

## 5. Security Checklist

- [ ] `JWT_SECRET` is ≥ 64 random bytes, not the default
- [ ] `MOCK_WEBHOOK_SECRET` rotated from dev default
- [ ] `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` generated (see below)
- [ ] No secrets committed to git (run `git log --all -p | grep -i secret`)
- [ ] CORS restricted to production domain
- [ ] Admin routes tested: non-ADMIN JWT returns 403
- [ ] Fraud velocity checks active
- [ ] Draw execution gate tested: attempt without mechanic/witness/snapshot returns 403

**Generate VAPID keys:**
```bash
npx web-push generate-vapid-keys
# Add output to .env:
# VAPID_PUBLIC_KEY=<public_key>
# VAPID_PRIVATE_KEY=<private_key>
# VAPID_SUBJECT=mailto:admin@bys.com
```

---

## 6. Draw Arena Legal Gate

- [ ] Legal authorization document reference format agreed with legal team
- [ ] At least 2 independent witnesses identified and briefed
- [ ] Draw mechanic documented and approved
- [ ] Test draw executed on staging with full gate flow
- [ ] Audit log reviewed post-test-draw
- [ ] Result publication flow tested end-to-end
- [ ] Winner claim form tested with simulated winner

---

## 7. Performance Checklist

- [ ] Lighthouse Performance score ≥ 85 on mobile
- [ ] Core Web Vitals: LCP < 2.5s, FID < 100ms, CLS < 0.1
- [ ] Next.js Image Optimization enabled
- [ ] Static assets served with `Cache-Control: immutable`
- [ ] Gzip compression active on Nginx
- [ ] Database indexes verified (run `EXPLAIN ANALYZE` on critical queries)

---

## 8. Sign-off

| Role | Name | Date | Signature |
|---|---|---|---|
| Technical Lead | | | |
| Legal Representative | | | |
| Operations | | | |

---

> **Until all items above are checked and signed off, this system is NOT production-ready.**
> Partial deployment to staging is permitted for testing purposes only.
