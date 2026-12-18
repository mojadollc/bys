import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { blogApi } from '@/lib/blog-api';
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
    const description = post.metaDesc || post.excerpt;
    return {
      title,
      description,
      alternates: { canonical: url },
      openGraph: {
        title,
        description,
        url,
        type: 'article',
        publishedTime: post.publishedAt ?? undefined,
        authors: [post.author.name],
        images: post.coverUrl ? [{ url: post.coverUrl, width: 1200, height: 630, alt: title }] : [],
      },
      twitter: { card: 'summary_large_image', title, description, images: post.coverUrl ? [post.coverUrl] : [] },
    };
  } catch {
    return { title: 'Post not found' };
  }
}

export const revalidate = 60;

export default async function BlogPostPage({ params }: { params: { slug: string } }) {
  let post: Awaited<ReturnType<typeof blogApi.bySlug>>;
  try {
    post = await blogApi.bySlug(params.slug);
  } catch {
    notFound();
  }

  const url = `${SITE}/blog/${post.slug}`;
  const date = post.publishedAt
    ? new Date(post.publishedAt).toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric' })
    : '';

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.excerpt,
    image: post.coverUrl || undefined,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    author: { '@type': 'Person', name: post.author.name },
    publisher: { '@type': 'Organization', name: 'MyLuckyWheels', url: SITE },
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    keywords: post.tags.join(', '),
  };

  return (
    <main className="max-w-3xl mx-auto px-4 py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <Link href="/blog" className="text-sm text-amber-600 hover:underline mb-6 inline-block">
        ← Back to Blog
      </Link>

      <article>
        <header className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 leading-tight mb-4">{post.title}</h1>

          <div className="flex items-center gap-3 mb-4">
            <div className="w-9 h-9 rounded-full bg-amber-500 flex items-center justify-center text-white font-bold text-sm shrink-0">
              {post.author.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="text-sm font-medium text-slate-800">{post.author.name}</p>
              {date && <time className="text-xs text-slate-400" dateTime={post.publishedAt ?? ''}>{date}</time>}
            </div>
          </div>

          {post.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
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

        <div
          className="prose prose-slate prose-lg max-w-none prose-headings:font-bold prose-a:text-amber-600 prose-img:rounded-lg"
          dangerouslySetInnerHTML={{ __html: post.content }}
        />

        <footer className="mt-10 pt-6 border-t border-slate-100">
          <ShareButtons url={url} title={post.title} />
        </footer>
      </article>
    </main>
  );
}
