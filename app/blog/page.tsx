import type { Metadata } from 'next';
import Link from 'next/link';
import { POSTS } from '@/lib/marketing/posts';
import { PageShell, PageHero, Band, SectionTitle, ClosingCTA } from '@/components/site/PageShell';
import { Art } from '@/components/site/Art';
import { Shot } from '@/components/site/Shot';

export const metadata: Metadata = {
  title: 'Blog | Vyapar Deepam',
  description: 'Practical notes for restaurant and food business owners: billing, kitchens, stock and cash.',
  alternates: { canonical: '/blog' },
};

export default function BlogPage() {
  return (
    <PageShell>
      <PageHero
        eyebrow="Blog"
        title={<>Notes for people who <em className="text-[#C8102E]">run</em> a food outlet.</>}
        intro="Practical writing on billing, kitchens, stock and cash."
        artSlug="reports-and-exports"
        artLabel="Blog"
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Blog' }]}
        secondary={{ href: '/faq', label: 'Read the FAQ' }}
      />
      <Band>
        {POSTS.length === 0 ? (
          <div className="max-w-[640px] rounded-3xl border border-[#17130F]/10 bg-[#FBF8F2] p-10">
            <SectionTitle title="Our first articles are on the way." intro="Nothing is published yet. In the meantime, the FAQ and the how-it-works page answer most setup questions." />
            <div className="mt-8 flex flex-wrap gap-6 text-[15px]">
              <Link href="/faq" className="text-[#C8102E] underline underline-offset-4">Help and FAQ</Link>
              <Link href="/how-it-works" className="text-[#C8102E] underline underline-offset-4">How it works</Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {POSTS.map((p) => (
              <Link key={p.slug} href={`/blog/${p.slug}`} className="group block">
                {p.shot ? <Shot name={p.shot} crop sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" /> : <Art slug="reports-and-exports" label={p.title} photo={p.photo} />}
                <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.16em] text-[#17130F]/50">{p.date}</p>
                <h3 className="mt-1 font-display text-[26px] leading-tight group-hover:text-[#C8102E]">{p.title}</h3>
                <p className="mt-2 text-[15px] leading-snug text-[#17130F]/65">{p.summary}</p>
              </Link>
            ))}
          </div>
        )}
      </Band>
      <ClosingCTA title="Put it into practice. Start free." />
    </PageShell>
  );
}
