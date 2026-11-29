import { decodeJwt, isTokenExpired } from '../lib/auth/tokens';

// Build a minimal JWT with given payload
function makeJwt(payload: Record<string, unknown>): string {
  const header  = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body    = btoa(JSON.stringify(payload)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${header}.${body}.sig`;
}

describe('decodeJwt', () => {
  it('decodes a valid JWT payload', () => {
    const token = makeJwt({ sub: 'u1', email: 'a@b.com', exp: 9999999999 });
    const result = decodeJwt(token);
    expect(result?.sub).toBe('u1');
    expect(result?.email).toBe('a@b.com');
  });

  it('returns null for malformed token', () => {
    expect(decodeJwt('not.a.token')).toBeNull();
  });
});

describe('isTokenExpired', () => {
  it('returns true for expired token', () => {
    const token = makeJwt({ exp: Math.floor(Date.now() / 1000) - 60 });
    expect(isTokenExpired(token)).toBe(true);
  });

  it('returns false for valid token', () => {
    const token = makeJwt({ exp: Math.floor(Date.now() / 1000) + 3600 });
    expect(isTokenExpired(token)).toBe(false);
  });

  it('returns true when exp is missing', () => {
    const token = makeJwt({ sub: 'u1' });
    expect(isTokenExpired(token)).toBe(true);
  });
});
