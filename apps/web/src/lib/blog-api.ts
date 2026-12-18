const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api';

export interface BlogAuthor { id: string; name: string; avatarUrl?: string | null; }

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverUrl: string;
  status: 'DRAFT' | 'PUBLISHED';
  authorId: string;
  author: BlogAuthor;
  metaTitle: string;
  metaDesc: string;
  tags: string[];
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BlogListResponse { posts: BlogPost[]; total: number; page: number; limit: number; }

async function get<T>(path: string, token?: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    next: { revalidate: 60 },
  });
  if (!res.ok) throw new Error(`Blog API ${res.status}`);
  return res.json();
}

async function mutate<T>(method: string, path: string, body: unknown, token: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Blog API ${res.status}: ${await res.text()}`);
  return res.json();
}

async function del<T>(path: string, token: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Blog API ${res.status}`);
  return res.json();
}

export const blogApi = {
  list: (page = 1, limit = 12, tag?: string) =>
    get<BlogListResponse>(`/blog?page=${page}&limit=${limit}${tag ? `&tag=${tag}` : ''}`),
  bySlug: (slug: string) => get<BlogPost>(`/blog/slug/${slug}`),
  adminList: (page = 1, limit = 20, token = '') =>
    get<BlogListResponse>(`/blog/admin/all?page=${page}&limit=${limit}`, token),
  adminGet: (id: string, token: string) => get<BlogPost>(`/blog/admin/${id}`, token),
  create: (body: Partial<BlogPost>, token: string) => mutate<BlogPost>('POST', '/blog/admin', body, token),
  update: (id: string, body: Partial<BlogPost>, token: string) => mutate<BlogPost>('PATCH', `/blog/admin/${id}`, body, token),
  remove: (id: string, token: string) => del<BlogPost>(`/blog/admin/${id}`, token),
  uploadUrl: (filename: string, token: string) =>
    mutate<{ uploadUrl: string; publicUrl: string; key: string }>('POST', '/blog/admin/upload-url', { filename }, token),
};
