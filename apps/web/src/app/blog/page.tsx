import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { blogApi, BlogPost } from '@/lib/blog-api';

export const metadata: Metadata = {
  title: 'Blog & Community | MyLuckyWheels',
  description: 'Stories, tips, and updates from the MyLuckyWheels community. Read about raffle winners, car guides, and more.',
  alternates: { canonical: 'https://myluckywheels.com/blog' },
  openGraph: {
    title: 'Blog & Community | MyLuckyWheels',
    description: 'Stories, tips, and updates from the MyLuckyWheels community.',
    url: 'https://myluckywheels.com/blog',
    type: 'website',
  },
};

export const revalidate = 60;

export default async function BlogPage({
  searchParams,
}: {
  searchParams: { page?: string; tag?: string };
}) {
  const page = Number(searchParams.page ?? 1);
  const tag = searchParams.tag;
  let data: Awaited<ReturnType<typeof blogApi.list>>;
  try {
    data = await blogApi.list(page, 12, tag);
  } catch {
    data = { posts: [], total: 0, page: 1, limit: 12 };
  }

  const totalPages = Math.ceil(data.total / data.limit);

  return (
    <main className="max-w-5xl mx-auto px-4 pt-[calc(var(--nav-height)+2.25rem+2.5rem)] pb-10">
      <header className="mb-10">
        <h1 className="text-4xl font-bold text-slate-900 mb-2">Blog & Community</h1>
        <p className="text-slate-500 text-lg">Stories, tips, and updates from the MyLuckyWheels community.</p>
      </header>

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
    </main>
  );
}

function BlogCard({ post }: { post: BlogPost }) {
  const date = post.publishedAt
    ? new Date(post.publishedAt).toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric' })
    : '';

  return (
    <article className="py-8 flex gap-6 group">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-6 h-6 rounded-full bg-amber-500 flex items-center justify-center text-white text-xs font-bold shrink-0">
            {post.author.name.charAt(0).toUpperCase()}
          </div>
          <span className="text-sm text-slate-500">{post.author.name}</span>
          {date && <span className="text-slate-300">·</span>}
          {date && <time className="text-sm text-slate-400" dateTime={post.publishedAt ?? ''}>{date}</time>}
        </div>
        <Link href={`/blog/${post.slug}`} className="block">
          <h2 className="text-xl font-bold text-slate-900 group-hover:text-amber-600 transition-colors line-clamp-2 mb-1">
            {post.title}
          </h2>
          {post.excerpt && (
            <p className="text-slate-500 line-clamp-2 text-sm leading-relaxed">{post.excerpt}</p>
          )}
        </Link>
        {post.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-3">
            {post.tags.map((tag) => (
              <Link
                key={tag}
                href={`/blog?tag=${encodeURIComponent(tag)}`}
                className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full hover:bg-amber-100 hover:text-amber-700 transition-colors"
              >
                {tag}
              </Link>
            ))}
          </div>
        )}
      </div>
      {post.coverUrl && (
        <Link href={`/blog/${post.slug}`} className="shrink-0 hidden sm:block">
          <Image
            src={post.coverUrl}
            alt={post.title}
            width={160}
            height={107}
            className="w-40 h-[107px] object-cover rounded-lg"
          />
        </Link>
      )}
    </article>
  );
}
