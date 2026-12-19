import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { blogApi, BlogPost } from '@/lib/blog-api';
import { ShareButtons } from './ShareButtons';

const SITE = 'https://myluckywheels.com';

export async function generateStaticParams() {
  try {
    const res = await blogApi.list(1, 200);
    return res.posts.map((p) => ({ slug: p.slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  try {
    const post = await blogApi.bySlug(params.slug);
    const url = `${SITE}/blog/${post.slug}`;
    const title = post.metaTitle || post.title;
    const description = post.metaDesc || post.excerpt || `Read "${post.title}" on MyLuckyWheels Blog.`;
    return {
      title,
      description,
      alternates: { canonical: url },
      robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 } },
      openGraph: {
        title,
        description,
        url,
        siteName: 'MyLuckyWheels',
        locale: 'en_PH',
        type: 'article',
        publishedTime: post.publishedAt ?? undefined,
        modifiedTime: post.updatedAt ?? undefined,
        authors: [post.author.name],
        tags: post.tags,
        images: post.coverUrl ? [{ url: post.coverUrl, width: 1200, height: 630, alt: title, type: 'image/webp' }] : [],
      },
      twitter: { card: 'summary_large_image', title, description, images: post.coverUrl ? [post.coverUrl] : [] },
    };
  } catch {
    return { title: 'Post not found', robots: { index: false, follow: false } };
  }
}

export const revalidate = 60;

export default async function BlogPostPage({ params }: { params: { slug: string } }) {
  let post: Awaited<ReturnType<typeof blogApi.bySlug>>;
  let recent: BlogPost[] = [];

  try {
    post = await blogApi.bySlug(params.slug);
    const recentData = await blogApi.list(1, 6);
    recent = recentData.posts.filter((p) => p.slug !== params.slug).slice(0, 5);
  } catch {
    notFound();
  }

  const url = `${SITE}/blog/${post.slug}`;
  const date = post.publishedAt
    ? new Date(post.publishedAt).toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric' })
    : '';

  const description = post.metaDesc || post.excerpt || `Read "${post.title}" on MyLuckyWheels Blog.`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    '@id': url,
    headline: post.title,
    description,
    ...(post.coverUrl && {
      image: { '@type': 'ImageObject', url: post.coverUrl, width: 1200, height: 630 },
    }),
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    author: { '@type': 'Person', name: post.author.name, url: SITE },
    publisher: {
      '@type': 'Organization',
      name: 'MyLuckyWheels',
      url: SITE,
      logo: { '@type': 'ImageObject', url: `${SITE}/logo.png`, width: 512, height: 512 },
    },
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    keywords: post.tags.join(', '),
    inLanguage: 'en-PH',
    isPartOf: { '@type': 'Blog', '@id': `${SITE}/blog`, name: 'MyLuckyWheels Blog' },
  };

  return (
    <main className="max-w-6xl mx-auto px-4 pt-[calc(var(--nav-height)+2.25rem+2.5rem)] pb-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <Link href="/blog" className="text-sm text-amber-600 hover:underline mb-8 inline-block">
        ← Back to Blog
      </Link>

      <div className="flex gap-12">
        {/* ── Article ── */}
        <article className="flex-1 min-w-0">
          <header className="mb-8">
            <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 leading-tight mb-5">{post.title}</h1>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-amber-500 flex items-center justify-center text-white font-bold text-sm shrink-0">
                {post.author.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-800">{post.author.name}</p>
                {date && <time className="text-xs text-slate-400" dateTime={post.publishedAt ?? ''}>{date}</time>}
              </div>
            </div>

            {post.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-5">
                {post.tags.map((tag) => (
                  <Link
                    key={tag}
                    href={`/blog?tag=${encodeURIComponent(tag)}`}
                    className="text-xs bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full hover:bg-amber-100 hover:text-amber-700 transition-colors"
                  >
                    {tag}
                  </Link>
                ))}
              </div>
            )}

            {post.coverUrl && (
              <Image
                src={post.coverUrl}
                alt={post.title}
                width={800}
                height={450}
                className="w-full rounded-xl object-cover max-h-[450px]"
                priority
              />
            )}
          </header>

          {/* Auto-formatted content via @tailwindcss/typography */}
          <div
            className="prose prose-slate prose-lg max-w-none
              prose-headings:font-bold prose-headings:text-slate-900
              prose-h2:text-2xl prose-h2:mt-10 prose-h2:mb-4
              prose-h3:text-xl prose-h3:mt-8 prose-h3:mb-3
              prose-p:text-slate-700 prose-p:leading-relaxed
              prose-a:text-amber-600 prose-a:no-underline hover:prose-a:underline
              prose-strong:text-slate-900
              prose-blockquote:border-l-4 prose-blockquote:border-amber-400 prose-blockquote:bg-amber-50 prose-blockquote:py-1 prose-blockquote:px-4 prose-blockquote:rounded-r-lg prose-blockquote:not-italic
              prose-code:bg-slate-100 prose-code:text-slate-800 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:text-sm prose-code:before:content-none prose-code:after:content-none
              prose-pre:bg-slate-900 prose-pre:text-slate-100 prose-pre:rounded-xl
              prose-img:rounded-xl prose-img:shadow-md
              prose-ul:list-disc prose-ol:list-decimal
              prose-li:text-slate-700"
            dangerouslySetInnerHTML={{ __html: post.content }}
          />

          <footer className="mt-12 pt-6 border-t border-slate-100">
            <ShareButtons url={url} title={post.title} />
          </footer>
        </article>

        {/* ── Right sidebar ── */}
        <aside className="hidden lg:block w-64 shrink-0">
          <div className="sticky top-24 space-y-8">
            {/* Author card */}
            <div className="flex items-center gap-3 pb-6 border-b border-slate-100">
              <div className="w-10 h-10 rounded-full bg-amber-500 flex items-center justify-center text-white font-bold shrink-0">
                {post.author.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-800">{post.author.name}</p>
                <p className="text-xs text-slate-400">Author</p>
              </div>
            </div>

            {/* Recent posts */}
            {recent.length > 0 && (
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-4">More Posts</h2>
                <ul className="space-y-4">
                  {recent.map((p) => {
                    const d = p.publishedAt
                      ? new Date(p.publishedAt).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })
                      : '';
                    return (
                      <li key={p.id} className="group">
                        <Link href={`/blog/${p.slug}`} className="flex gap-3 items-start">
                          {p.coverUrl ? (
                            <Image
                              src={p.coverUrl}
                              alt={p.title}
                              width={48}
                              height={48}
                              className="w-12 h-12 rounded object-cover shrink-0"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded bg-slate-100 shrink-0" />
                          )}
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-800 group-hover:text-amber-600 transition-colors line-clamp-2 leading-snug">
                              {p.title}
                            </p>
                            {d && <p className="text-xs text-slate-400 mt-0.5">{d}</p>}
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {/* Tags */}
            {post.tags.length > 0 && (
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-3">Topics</h2>
                <div className="flex flex-wrap gap-2">
                  {post.tags.map((tag) => (
                    <Link
                      key={tag}
                      href={`/blog?tag=${encodeURIComponent(tag)}`}
                      className="text-xs px-3 py-1 rounded-full border border-slate-200 text-slate-600 hover:border-amber-400 hover:text-amber-600 transition-colors"
                    >
                      {tag}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}
