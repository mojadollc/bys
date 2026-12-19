import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { blogApi, BlogPost } from '@/lib/blog-api';

const SITE = 'https://myluckywheels.com';

export async function generateMetadata({
  searchParams,
}: {
  searchParams: { page?: string; tag?: string };
}): Promise<Metadata> {
  const page = Number(searchParams.page ?? 1);
  const tag = searchParams.tag;
  const isFiltered = page > 1 || !!tag;

  const title = tag
    ? `${tag} Articles | MyLuckyWheels Blog`
    : 'Blog & Community | MyLuckyWheels';
  const description = 'Stories, tips, and updates from the MyLuckyWheels community. Read about raffle winners, car guides, and more.';

  return {
    title,
    description,
    alternates: { canonical: `${SITE}/blog` },
    robots: isFiltered
      ? { index: false, follow: true }
      : { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 } },
    openGraph: {
      title,
      description,
      url: `${SITE}/blog`,
      siteName: 'MyLuckyWheels',
      locale: 'en_PH',
      type: 'website',
    },
  };
}

export const revalidate = 60;

export default async function BlogPage({
  searchParams,
}: {
  searchParams: { page?: string; tag?: string };
}) {
  const page = Number(searchParams.page ?? 1);
  const tag = searchParams.tag;

  const isFiltered = page > 1 || !!tag;
  let data: Awaited<ReturnType<typeof blogApi.list>>;
  let recent: BlogPost[] = [];

  try {
    [data] = await Promise.all([blogApi.list(page, 12, tag)]);
    // Fetch recent posts for sidebar (always page 1, no tag filter)
    const recentData = await blogApi.list(1, 5);
    recent = recentData.posts;
  } catch {
    data = { posts: [], total: 0, page: 1, limit: 12 };
  }

  const totalPages = Math.ceil(data.total / data.limit);
  const allTags = Array.from(new Set(data.posts.flatMap((p) => p.tags))).slice(0, 20);

  return (
    <main className="max-w-6xl mx-auto px-4 pt-[calc(var(--nav-height)+2.25rem+2.5rem)] pb-16">
      <header className="mb-10 border-b border-slate-200 pb-6">
        <h1 className="text-3xl font-bold text-slate-900 mb-1">Blog & Community</h1>
        <p className="text-slate-500">Stories, tips, and updates from the MyLuckyWheels community.</p>
      </header>

      <div className="flex gap-12">
        {/* ── Main feed ── */}
        <section className="flex-1 min-w-0">
          {data.posts.length === 0 ? (
            <p className="text-slate-400 text-center py-20">No posts yet. Check back soon!</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.posts.map((post) => (
                <BlogCard key={post.id} post={post} />
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <nav className="flex justify-center gap-2 mt-10" aria-label="Pagination">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <Link
                  key={p}
                  href={`/blog?page=${p}${tag ? `&tag=${tag}` : ''}`}
                  className={`px-3 py-1 rounded text-sm font-medium ${
                    p === page ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {p}
                </Link>
              ))}
            </nav>
          )}
        </section>

        {/* ── Right sidebar ── */}
        <aside className="hidden lg:block w-72 shrink-0">
          {/* Recent posts */}
          <div className="mb-8">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-4">Recent Posts</h2>
            <ul className="space-y-4">
              {recent.map((post) => {
                const date = post.publishedAt
                  ? new Date(post.publishedAt).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })
                  : '';
                return (
                  <li key={post.id} className="group">
                    <Link href={`/blog/${post.slug}`} className="flex gap-3 items-start">
                      <BlogThumb
                        src={post.coverUrl}
                        alt={post.title}
                        width={56}
                        height={56}
                        className="w-14 h-14 rounded object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-800 group-hover:text-amber-600 transition-colors line-clamp-2 leading-snug">
                          {post.title}
                        </p>
                        {date && <p className="text-xs text-slate-400 mt-0.5">{date}</p>}
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Tags */}
          {allTags.length > 0 && (
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-3">Topics</h2>
              <div className="flex flex-wrap gap-2">
                {allTags.map((t) => (
                  <Link
                    key={t}
                    href={`/blog?tag=${encodeURIComponent(t)}`}
                    className={`text-xs px-3 py-1 rounded-full border transition-colors ${
                      tag === t
                        ? 'bg-amber-500 text-white border-amber-500'
                        : 'border-slate-200 text-slate-600 hover:border-amber-400 hover:text-amber-600'
                    }`}
                  >
                    {t}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}

function BlogThumb({ src, alt, width, height, className }: { src?: string | null; alt: string; width: number; height: number; className: string }) {
  if (src) {
    return <Image src={src} alt={alt} width={width} height={height} className={className} />;
  }
  return (
    <div className={`${className} bg-gradient-to-br from-amber-50 via-orange-100 to-amber-200 flex items-center justify-center shrink-0`}>
      <svg viewBox="0 0 80 80" fill="none" className="w-1/2 h-1/2 opacity-30">
        <rect width="80" height="80" rx="8" fill="url(#tg)"/>
        <text x="50%" y="54%" dominantBaseline="middle" textAnchor="middle" fontSize="38" fontWeight="800" fill="#FB5607" fontFamily="system-ui">M</text>
        <defs>
          <linearGradient id="tg" x1="0" y1="0" x2="80" y2="80" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FFBE0B"/>
            <stop offset="1" stopColor="#FB5607"/>
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}

function BlogCard({ post }: { post: BlogPost }) {
  const date = post.publishedAt
    ? new Date(post.publishedAt).toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric' })
    : '';

  return (
    <article className="py-7 flex gap-6 group">
      <div className="flex-1 min-w-0">
        {/* Author row */}
        <div className="flex items-center gap-2 mb-2">
          <div className="w-6 h-6 rounded-full bg-amber-500 flex items-center justify-center text-white text-xs font-bold shrink-0">
            {post.author.name.charAt(0).toUpperCase()}
          </div>
          <span className="text-sm text-slate-600 font-medium">{post.author.name}</span>
          {date && <span className="text-slate-300">·</span>}
          {date && <time className="text-sm text-slate-400" dateTime={post.publishedAt ?? ''}>{date}</time>}
        </div>

        <Link href={`/blog/${post.slug}`} className="block">
          <h2 className="text-xl font-bold text-slate-900 group-hover:text-amber-600 transition-colors line-clamp-2 mb-1 leading-snug">
            {post.title}
          </h2>
          {post.excerpt && (
            <p className="text-slate-500 line-clamp-2 text-sm leading-relaxed">{post.excerpt}</p>
          )}
        </Link>

        <div className="flex items-center gap-3 mt-3">
          {post.tags.slice(0, 3).map((tag) => (
            <Link
              key={tag}
              href={`/blog?tag=${encodeURIComponent(tag)}`}
              className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full hover:bg-amber-100 hover:text-amber-700 transition-colors"
            >
              {tag}
            </Link>
          ))}
        </div>
      </div>

      <Link href={`/blog/${post.slug}`} className="shrink-0 hidden sm:block">
        <BlogThumb
          src={post.coverUrl}
          alt={post.title}
          width={160}
          height={107}
          className="w-40 h-[107px] object-cover rounded-lg"
        />
      </Link>
    </article>
  );
}
