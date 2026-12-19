'use client';
import { useEffect, useState } from 'react';
import { BookOpen, Plus, Pencil, Trash2, Loader2, Eye, EyeOff } from 'lucide-react';
import { adminApi, type BlogPostAdmin } from '@/lib/auth/admin-api';
import Modal from '@/components/ui/Modal';
import ImageUpload from '@/components/ui/ImageUpload';

const STATUS_STYLE: Record<string, string> = {
  DRAFT:     'bg-slate-100 text-slate-600 ring-slate-200',
  PUBLISHED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
};

const EMPTY = {
  title: '', slug: '', excerpt: '', content: '',
  coverUrl: '', metaTitle: '', metaDesc: '',
  tags: '', status: 'DRAFT' as 'DRAFT' | 'PUBLISHED',
};

function toSlug(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));
}

// Sentence-boundary patterns that signal a new paragraph
const PARA_BREAK = /([.!?])\s{1,2}(?=[A-Z“‘])/g;

function plainTextToHtml(raw: string): string {
  // 1. Decode HTML entities (handles copy from browser/Facebook)
  const text = decodeHtmlEntities(raw);

  // 2. Normalise line endings
  let normalised = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  // 3. If the whole thing is one block (no blank lines), split on sentence boundaries
  const hasBlankLines = /\n\s*\n/.test(normalised);
  if (!hasBlankLines) {
    normalised = normalised.replace(PARA_BREAK, '$1\n\n');
  }

  const blocks = normalised.split(/\n{2,}/).map((b) => b.replace(/\n/g, ' ').trim()).filter(Boolean);
  const html: string[] = [];

  for (const block of blocks) {
    // Markdown-style headings
    if (/^#{1,3}\s/.test(block)) {
      const level = block.match(/^(#{1,3})/)?.[1].length ?? 2;
      html.push(`<h${level}>${block.replace(/^#{1,3}\s/, '')}</h${level}>`);
      continue;
    }

    // Bullet list item
    if (/^[-*•]\s/.test(block)) {
      html.push(`<ul><li>${block.replace(/^[-*•]\s/, '')}</li></ul>`);
      continue;
    }

    // Numbered list item
    if (/^\d+\.\s/.test(block)) {
      html.push(`<ol><li>${block.replace(/^\d+\.\s/, '')}</li></ol>`);
      continue;
    }

    // Short line (≤ 80 chars) that reads like a heading:
    // starts with capital, ends without sentence punctuation, no URL
    const looksLikeHeading =
      block.length <= 80 &&
      /^[A-Z]/.test(block) &&
      !/[.!?,;]$/.test(block) &&
      !/https?:\/\//.test(block);

    if (looksLikeHeading) {
      html.push(`<h2>${block}</h2>`);
      continue;
    }

    // URL-only line → clickable link
    if (/^https?:\/\/\S+$/.test(block)) {
      html.push(`<p><a href="${block}" target="_blank" rel="noopener noreferrer">${block}</a></p>`);
      continue;
    }

    html.push(`<p>${block}</p>`);
  }

  return html.join('\n');
}

export default function AdminBlogPage() {
  const [posts, setPosts]   = useState<BlogPostAdmin[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]   = useState('');
  const [saving, setSaving] = useState(false);
  const [modal, setModal]   = useState<{ open: boolean; editing: BlogPostAdmin | null }>({ open: false, editing: null });
  const [form, setForm]     = useState(EMPTY);

  async function load() {
    setLoading(true);
    try {
      const res = await adminApi.listBlogPosts();
      setPosts(res.posts);
    } catch { setError('Failed to load posts'); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  function openCreate() { setForm(EMPTY); setModal({ open: true, editing: null }); }
  function openEdit(p: BlogPostAdmin) {
    setForm({
      title: p.title, slug: p.slug, excerpt: p.excerpt, content: p.content,
      coverUrl: p.coverUrl, metaTitle: p.metaTitle, metaDesc: p.metaDesc,
      tags: p.tags.join(', '), status: p.status,
    });
    setModal({ open: true, editing: p });
  }
  function closeModal() { setModal({ open: false, editing: null }); setError(''); }

  function field(key: keyof typeof EMPTY) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));
  }

  function handleTitleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const title = e.target.value;
    setForm((f) => ({ ...f, title, slug: modal.editing ? f.slug : toSlug(title) }));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    const payload = {
      ...form,
      tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
    };
    try {
      if (modal.editing) await adminApi.updateBlogPost(modal.editing.id, payload);
      else await adminApi.createBlogPost(payload);
      closeModal();
      await load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save');
    } finally { setSaving(false); }
  }

  async function handleDelete(p: BlogPostAdmin) {
    if (!confirm(`Delete "${p.title}"?`)) return;
    try { await adminApi.deleteBlogPost(p.id); await load(); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed'); }
  }

  async function togglePublish(p: BlogPostAdmin) {
    const next = p.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    try { await adminApi.updateBlogPost(p.id, { status: next }); await load(); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed'); }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Blog & Community</h1>
          <p className="text-sm text-slate-500 mt-0.5">Manage blog posts</p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" /> New Post
        </button>
      </div>

      {error && !modal.open && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">{error}</div>
      )}

      {loading ? (
        <div className="flex justify-center py-24"><Loader2 className="w-7 h-7 text-indigo-600 animate-spin" /></div>
      ) : posts.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-16 text-center">
          <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 text-sm">No posts yet</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-50">
          {posts.map((p) => (
            <div key={p.id} className="flex items-center gap-4 px-5 py-4 hover:bg-slate-50 transition-colors">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ring-1 ${STATUS_STYLE[p.status]}`}>
                    {p.status}
                  </span>
                  {p.tags.slice(0, 3).map((t) => (
                    <span key={t} className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">{t}</span>
                  ))}
                </div>
                <p className="font-semibold text-slate-900 truncate">{p.title}</p>
                <p className="text-slate-400 text-xs font-mono">/blog/{p.slug}</p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  onClick={() => togglePublish(p)}
                  title={p.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                  className="text-slate-400 hover:text-emerald-600 transition-colors"
                >
                  {p.status === 'PUBLISHED' ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
                <button onClick={() => openEdit(p)} className="text-slate-400 hover:text-indigo-600 transition-colors">
                  <Pencil className="w-4 h-4" />
                </button>
                <button onClick={() => handleDelete(p)} className="text-slate-400 hover:text-red-600 transition-colors">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modal.open} onClose={closeModal} title={modal.editing ? 'Edit Post' : 'New Post'}>
        <form onSubmit={handleSave} className="space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg px-3 py-2">{error}</div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Title <span className="text-red-500">*</span></label>
              <input
                required value={form.title} onChange={handleTitleChange}
                placeholder="My first post"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Slug <span className="text-red-500">*</span></label>
              <input
                required value={form.slug} onChange={field('slug')}
                placeholder="my-first-post"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Excerpt</label>
              <textarea
                value={form.excerpt} onChange={field('excerpt')} rows={2}
                placeholder="Short summary shown in the list..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Content (HTML) <span className="text-red-500">*</span>
                <span className="ml-2 text-slate-400 font-normal">— paste plain text to auto-format</span>
              </label>
              <textarea
                required value={form.content} onChange={field('content')} rows={10}
                placeholder="<p>Write your post here...</p>"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-mono resize-y focus:outline-none focus:ring-2 focus:ring-indigo-500"
                onPaste={(e) => {
                  const text = e.clipboardData.getData('text/plain');
                  if (text) {
                    e.preventDefault();
                    setForm((f) => ({ ...f, content: plainTextToHtml(text) }));
                  }
                }}
              />
            </div>

            <div className="sm:col-span-2">
              <ImageUpload
                folder="blog"
                values={form.coverUrl ? [form.coverUrl] : []}
                onChange={(urls) => setForm((f) => ({ ...f, coverUrl: urls[0] ?? '' }))}
                label="Cover Image (webp recommended)"
                max={1}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Tags (comma-separated)</label>
              <input
                value={form.tags} onChange={field('tags')}
                placeholder="raffle, winner, tips"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
              <select
                value={form.status} onChange={field('status')}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="DRAFT">Draft</option>
                <option value="PUBLISHED">Published</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Meta Title</label>
              <input
                value={form.metaTitle} onChange={field('metaTitle')}
                placeholder="SEO title (defaults to post title)"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Meta Description</label>
              <input
                value={form.metaDesc} onChange={field('metaDesc')}
                placeholder="SEO description (defaults to excerpt)"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <button type="button" onClick={closeModal} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">
              Cancel
            </button>
            <button
              type="submit" disabled={saving}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-lg transition-colors"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {modal.editing ? 'Save Changes' : 'Create Post'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
