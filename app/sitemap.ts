import type { MetadataRoute } from 'next';
import { INDUSTRIES, FEATURES } from '@/lib/marketing/catalog';
import { POSTS } from '@/lib/marketing/posts';
import { GUIDES } from '@/lib/marketing/guides';
import { SITE_URL } from '@/lib/constants';

const BASE = SITE_URL;

// The public pages. The app itself (dashboard, POS, admin) is not listed.
export default function sitemap(): MetadataRoute.Sitemap {
  const fixed = ['', '/features', '/industries', '/pricing', '/printing', '/about', '/contact', '/faq', '/security', '/how-it-works', '/integrations', '/blog', '/careers', '/privacy', '/terms', '/refund-policy', '/demo', '/hardware', '/help'];
  const now = new Date();
  return [
    ...fixed.map((p) => ({ url: `${BASE}${p}`, lastModified: now, priority: p === '' ? 1 : 0.7 })),
    ...INDUSTRIES.map((i) => ({ url: `${BASE}/industries/${i.slug}`, lastModified: now, priority: 0.6 })),
    ...FEATURES.map((f) => ({ url: `${BASE}/features/${f.slug}`, lastModified: now, priority: 0.6 })),
    ...GUIDES.map((g) => ({ url: `${BASE}/help/${g.slug}`, lastModified: now, priority: 0.5 })),
    ...POSTS.map((p) => ({ url: `${BASE}/blog/${p.slug}`, lastModified: new Date(p.date), priority: 0.5 })),
  ];
}
