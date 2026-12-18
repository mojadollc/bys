import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/admin/',
          '/dashboard/',
          '/auth/',
          '/api/',
          '/_next/',
          '/offline',
        ],
      },
      // Allow Google Image bot full access for image search
      {
        userAgent: 'Googlebot-Image',
        allow: '/',
      },
      // Allow AdsBot for ad quality checks
      {
        userAgent: 'AdsBot-Google',
        allow: '/',
        disallow: ['/admin/', '/dashboard/', '/auth/', '/api/'],
      },
    ],
    sitemap: 'https://myluckywheels.com/sitemap.xml',
    host: 'https://myluckywheels.com',
  };
}
