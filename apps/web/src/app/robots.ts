import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/metadata';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/*/random'] },
    sitemap: [0, 1, 2, 3, 4].map((id) => `${SITE_URL}/sitemap/${id}.xml`),
  };
}
