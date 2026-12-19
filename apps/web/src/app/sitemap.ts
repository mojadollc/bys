import type { MetadataRoute } from 'next';
import { api } from '@/lib/api';
import { blogApi } from '@/lib/blog-api';
import type { Raffle } from '@bys/types';
import type { ApiVehicle } from '@/lib/types/api';

const SITE = 'https://myluckywheels.com';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date().toISOString();

  // ── Static routes ──────────────────────────────────────────────────────────
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: SITE,                        lastModified: now, changeFrequency: 'daily',   priority: 1.0  },
    { url: `${SITE}/raffles`,           lastModified: now, changeFrequency: 'hourly',  priority: 0.95 },
    { url: `${SITE}/vehicles`,          lastModified: now, changeFrequency: 'daily',   priority: 0.9  },
    { url: `${SITE}/winners`,           lastModified: now, changeFrequency: 'weekly',  priority: 0.85 },
    { url: `${SITE}/arena`,             lastModified: now, changeFrequency: 'hourly',  priority: 0.85 },
    { url: `${SITE}/arena/verify`,      lastModified: now, changeFrequency: 'weekly',  priority: 0.7  },
    { url: `${SITE}/trust`,             lastModified: now, changeFrequency: 'monthly', priority: 0.8  },
    { url: `${SITE}/faq`,               lastModified: now, changeFrequency: 'monthly', priority: 0.75 },
    { url: `${SITE}/campaigns`,         lastModified: now, changeFrequency: 'weekly',  priority: 0.7  },
    { url: `${SITE}/events`,            lastModified: now, changeFrequency: 'weekly',  priority: 0.65 },
    { url: `${SITE}/contact`,           lastModified: now, changeFrequency: 'monthly', priority: 0.6  },
    { url: `${SITE}/terms`,             lastModified: now, changeFrequency: 'yearly',  priority: 0.3  },
    { url: `${SITE}/privacy`,           lastModified: now, changeFrequency: 'yearly',  priority: 0.3  },
    { url: `${SITE}/blog`,              lastModified: now, changeFrequency: 'daily',   priority: 0.8  },
  ];

  // ── Dynamic raffle pages ───────────────────────────────────────────────────
  let raffleRoutes: MetadataRoute.Sitemap = [];
  try {
    const raffles = await api.get<Raffle[]>('/raffles');
    raffleRoutes = raffles
      .filter((r) => r.status !== 'DRAFT')
      .map((r) => ({
        url: `${SITE}/raffles/${r.id}`,
        lastModified: (r as { updatedAt?: string }).updatedAt ?? now,
        changeFrequency: r.status === 'ACTIVE' ? ('hourly' as const) : ('monthly' as const),
        priority: r.status === 'ACTIVE' ? 0.95 : 0.5,
      }));
  } catch { /* API unavailable at build time — static routes still indexed */ }

  // ── Dynamic vehicle pages ──────────────────────────────────────────────────
  let vehicleRoutes: MetadataRoute.Sitemap = [];
  try {
    const vehicles = await api.get<ApiVehicle[]>('/vehicles');
    vehicleRoutes = vehicles
      .filter((v) => v.isActive)
      .map((v) => ({
        url: `${SITE}/vehicles/${v.id}`,
        lastModified: (v as { updatedAt?: string }).updatedAt ?? now,
        changeFrequency: 'weekly' as const,
        priority: 0.8,
      }));
  } catch { /* API unavailable at build time */ }

  // ── Dynamic blog post pages ──────────────────────────────────────────────
  let blogRoutes: MetadataRoute.Sitemap = [];
  try {
    const res = await blogApi.list(1, 200);
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    blogRoutes = res.posts.map((p) => {
      const published = p.publishedAt ? new Date(p.publishedAt).getTime() : 0;
      const isRecent = published > sevenDaysAgo;
      return {
        url: `${SITE}/blog/${p.slug}`,
        lastModified: p.updatedAt ?? now,
        changeFrequency: (isRecent ? 'daily' : 'weekly') as 'daily' | 'weekly',
        priority: isRecent ? 0.85 : 0.75,
      };
    });
  } catch { /* API unavailable at build time */ }

  return [...staticRoutes, ...raffleRoutes, ...vehicleRoutes, ...blogRoutes];
}
