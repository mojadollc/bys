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

  // Estimated reading time
  const wordCount = post.content.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
  const readMins  = Math.max(1, Math.round(wordCount / 200));

  return (
    // White reading surface — lifts out of the dark site background
    <div className="min-h-screen bg-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* ── Top bar ── */}
      <div className="border-b border-slate-100 bg-white sticky top-0 z-10">
        <div className="max-w-[680px] mx-auto px-5 h-14 flex items-center justify-between">
          <Link href="/blog" className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 transition-colors">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
            Blog
          </Link>
          <ShareButtons url={url} title={post.title} compact />
        </div>
      </div>

      {/* ── Article column — Medium uses ~680px max ── */}
      <article className="max-w-[680px] mx-auto px-5 pt-12 pb-24">

        {/* Tags above title */}
        {post.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-6">
            {post.tags.map((tag) => (
              <Link
                key={tag}
                href={`/blog?tag=${encodeURIComponent(tag)}`}
                className="text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full hover:bg-amber-100 transition-colors"
              >
                {tag}
              </Link>
            ))}
          </div>
        )}

        {/* Title */}
        <h1 className="text-[2rem] sm:text-[2.5rem] font-bold text-slate-900 leading-[1.2] tracking-tight mb-5">
          {post.title}
        </h1>

        {/* Excerpt / subtitle */}
        {post.excerpt && (
          <p className="text-xl text-slate-500 leading-relaxed mb-8 font-normal">
            {post.excerpt}
          </p>
        )}

        {/* Author row — Medium style */}
        <div className="flex items-center gap-3 py-5 border-y border-slate-100 mb-10">
          <div className="w-11 h-11 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white font-bold text-base shrink-0 shadow-sm">
            {post.author.name.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-slate-900 leading-none mb-1">{post.author.name}</p>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              {date && <time dateTime={post.publishedAt ?? ''}>{date}</time>}
              {date && <span>·</span>}
              <span>{readMins} min read</span>
            </div>
          </div>
        </div>

        {/* Cover image — full width, no border-radius like Medium */}
        {post.coverUrl && (
          <figure className="-mx-5 sm:mx-0 mb-12">
            <Image
              src={post.coverUrl}
              alt={post.title}
              width={800}
              height={450}
              className="w-full object-cover sm:rounded-lg"
              style={{ maxHeight: '480px' }}
              priority
            />
          </figure>
        )}

        {/* ── Body content — Medium-style typography ── */}
        <div
          className="
            [&_p]:text-[1.125rem] [&_p]:leading-[1.85] [&_p]:text-slate-700 [&_p]:mb-7
            [&_h2]:text-[1.6rem] [&_h2]:font-bold [&_h2]:text-slate-900 [&_h2]:leading-tight [&_h2]:mt-14 [&_h2]:mb-4
            [&_h3]:text-[1.25rem] [&_h3]:font-bold [&_h3]:text-slate-900 [&_h3]:leading-snug [&_h3]:mt-10 [&_h3]:mb-3
            [&_h4]:text-[1.05rem] [&_h4]:font-semibold [&_h4]:text-slate-800 [&_h4]:mt-8 [&_h4]:mb-2
            [&_strong]:text-slate-900 [&_strong]:font-semibold
            [&_em]:italic [&_em]:text-slate-600
            [&_a]:text-amber-600 [&_a]:underline [&_a]:underline-offset-2 [&_a]:decoration-amber-300 hover:[&_a]:decoration-amber-500 [&_a]:transition-colors
            [&_ul]:mb-7 [&_ul]:pl-6 [&_ul]:space-y-2
            [&_ol]:mb-7 [&_ol]:pl-6 [&_ol]:space-y-2
            [&_li]:text-[1.125rem] [&_li]:leading-[1.75] [&_li]:text-slate-700
            [&_ul>li]:list-disc [&_ul>li]:marker:text-amber-400
            [&_ol>li]:list-decimal [&_ol>li]:marker:text-slate-400
            [&_blockquote]:border-l-[3px] [&_blockquote]:border-slate-900 [&_blockquote]:pl-6 [&_blockquote]:my-10 [&_blockquote]:not-italic
            [&_blockquote_p]:text-[1.3rem] [&_blockquote_p]:leading-[1.6] [&_blockquote_p]:text-slate-800 [&_blockquote_p]:font-medium [&_blockquote_p]:mb-0
            [&_hr]:border-none [&_hr]:flex [&_hr]:items-center [&_hr]:justify-center [&_hr]:my-14 [&_hr]:before:content-['···'] [&_hr]:before:text-slate-300 [&_hr]:before:text-2xl [&_hr]:before:tracking-[0.5em]
            [&_pre]:bg-slate-950 [&_pre]:text-slate-100 [&_pre]:rounded-xl [&_pre]:p-5 [&_pre]:overflow-x-auto [&_pre]:text-sm [&_pre]:leading-relaxed [&_pre]:my-8
            [&_code]:bg-slate-100 [&_code]:text-slate-800 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-[0.875em] [&_code]:before:content-none [&_code]:after:content-none
            [&_img]:rounded-lg [&_img]:shadow-sm [&_img]:my-8 [&_img]:w-full
            [&_figure]:my-10 [&_figcaption]:text-center [&_figcaption]:text-sm [&_figcaption]:text-slate-400 [&_figcaption]:mt-3
          "
          dangerouslySetInnerHTML={{ __html: post.content }}
        />

        {/* ── Footer ── */}
        <div className="mt-16 pt-8 border-t border-slate-100 space-y-8">
          {/* Tags */}
          {post.tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {post.tags.map((tag) => (
                <Link
                  key={tag}
                  href={`/blog?tag=${encodeURIComponent(tag)}`}
                  className="text-sm text-slate-600 bg-slate-100 hover:bg-slate-200 px-4 py-1.5 rounded-full transition-colors"
                >
                  {tag}
                </Link>
              ))}
            </div>
          )}

          <ShareButtons url={url} title={post.title} />

          {/* Author bio card */}
          <div className="flex items-start gap-4 p-6 bg-slate-50 rounded-2xl border border-slate-100">
            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white font-bold text-xl shrink-0 shadow-sm">
              {post.author.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-1">Written by</p>
              <p className="font-bold text-slate-900 text-base mb-1">{post.author.name}</p>
              <p className="text-sm text-slate-500">MyLuckyWheels — Philippines' #1 online car raffle platform.</p>
            </div>
          </div>
        </div>
      </article>

      {/* ── More posts ── */}
      {recent.length > 0 && (
        <div className="border-t border-slate-100 bg-slate-50 py-16">
          <div className="max-w-[680px] mx-auto px-5">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-8">More from MyLuckyWheels</h2>
            <div className="space-y-8">
              {recent.map((p) => {
                const d = p.publishedAt
                  ? new Date(p.publishedAt).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })
                  : '';
                const wc = p.content ? p.content.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length : 0;
                const rm = Math.max(1, Math.round(wc / 200));
                return (
                  <Link key={p.id} href={`/blog/${p.slug}`} className="flex gap-5 items-start group">
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-slate-900 text-base leading-snug group-hover:text-amber-600 transition-colors line-clamp-2 mb-1">{p.title}</p>
                      {p.excerpt && <p className="text-sm text-slate-500 line-clamp-2 leading-relaxed mb-2">{p.excerpt}</p>}
                      <p className="text-xs text-slate-400">{d}{d && rm ? ' · ' : ''}{rm ? `${rm} min read` : ''}</p>
                    </div>
                    {p.coverUrl ? (
                      <Image src={p.coverUrl} alt={p.title} width={80} height={80}
                        className="w-20 h-20 rounded-lg object-cover shrink-0"
                      />
                    ) : (
                      <div className="w-20 h-20 rounded-lg bg-gradient-to-br from-amber-50 via-orange-100 to-amber-200 flex items-center justify-center shrink-0">
                        <svg viewBox="0 0 80 80" fill="none" className="w-10 h-10 opacity-30">
                          <text x="50%" y="54%" dominantBaseline="middle" textAnchor="middle" fontSize="38" fontWeight="800" fill="#FB5607" fontFamily="system-ui">M</text>
                        </svg>
                      </div>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
