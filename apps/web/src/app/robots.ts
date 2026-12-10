import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/admin',
          '/dashboard',
          '/arena',
          '/auth',
          '/api/',
          '/_next/',
        ],
      },
      // Allow Google Image bot full access for image search
      {
        userAgent: 'Googlebot-Image',
        allow: '/',
      },
    ],
    sitemap: 'https://myluckywheels.com/sitemap.xml',
    host: 'https://myluckywheels.com',
  };
}
