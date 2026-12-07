import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/constants';

// Search engines may read the public pages. The app, the admin panel and the API are private.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', '/admin2006', '/dashboard', '/place-order', '/settings', '/staff-access', '/theft-control', '/billing', '/onboarding', '/login'],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
