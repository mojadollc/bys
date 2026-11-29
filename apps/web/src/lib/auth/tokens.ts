import Cookies from 'js-cookie';

const ACCESS_KEY  = 'bys_access';
const REFRESH_KEY = 'bys_refresh';

export const tokenStore = {
  setTokens(access: string, refresh: string) {
    Cookies.set(ACCESS_KEY,  access,  { expires: 1 / 96, sameSite: 'strict' }); // 15 min
    Cookies.set(REFRESH_KEY, refresh, { expires: 7,       sameSite: 'strict' }); // 7 days
  },
  getAccess():  string | undefined { return Cookies.get(ACCESS_KEY); },
  getRefresh(): string | undefined { return Cookies.get(REFRESH_KEY); },
  clear() {
    Cookies.remove(ACCESS_KEY);
    Cookies.remove(REFRESH_KEY);
  },
};

export function decodeJwt(token: string): Record<string, unknown> | null {
  try {
    const payload = token.split('.')[1];
    return JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
  } catch {
    return null;
  }
}

export function isTokenExpired(token: string): boolean {
  const payload = decodeJwt(token);
  if (!payload || typeof payload.exp !== 'number') return true;
  return payload.exp * 1000 < Date.now() + 30_000; // 30s buffer
}
