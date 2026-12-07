const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api';

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...init?.headers },
    ...(path === '/raffles' || path.startsWith('/raffles/')
      ? { cache: 'no-store' as const }
      : { next: { revalidate: 30 } }),
    ...init,
  });
  if (!res.ok) throw new Error(`API error ${res.status}: ${await res.text()}`);
  return res.json();
}

export const api = {
  get:    <T>(path: string)                  => apiFetch<T>(path),
  post:   <T>(path: string, body: unknown)   => apiFetch<T>(path, { method: 'POST',   body: JSON.stringify(body), cache: 'no-store' }),
  patch:  <T>(path: string, body: unknown)   => apiFetch<T>(path, { method: 'PATCH',  body: JSON.stringify(body), cache: 'no-store' }),
  delete: <T>(path: string)                  => apiFetch<T>(path, { method: 'DELETE',                             cache: 'no-store' }),
};
