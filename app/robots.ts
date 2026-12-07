import type { MetadataRoute } from 'next';

// Search engines may read the public pages. The app, the admin panel and the API are private.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', '/admin2006', '/dashboard', '/place-order', '/settings', '/staff-access', '/theft-control', '/billing', '/onboarding', '/login'],
    },
    sitemap: 'https://vyaparadeepam.in/sitemap.xml',
  };
}
