import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { POSTS } from '@/lib/marketing/posts';
import { FEATURE_BY_SLUG } from '@/lib/marketing/catalog';
import { PageShell, Band, ClosingCTA, Breadcrumbs, JsonLd } from '@/components/site/PageShell';
import { Art } from '@/components/site/Art';
import { Shot } from '@/components/site/Shot';

export function generateStaticParams() {
  return POSTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = POSTS.find((p) => p.slug === slug);
  return post
    ? { title: `${post.title} | Vyapar Deepam`, description: post.summary, alternates: { canonical: `/blog/${post.slug}` }, openGraph: { type: 'article', title: post.title, description: post.summary, ...(post.shot ? { images: [`/site/shots/${post.shot}.webp`] } : {}) } }
    : {};
}

const readMinutes = (body: string[]) => Math.max(2, Math.round(body.join(' ').split(/\s+/).length / 200));

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = POSTS.find((p) => p.slug === slug);
  if (!post) notFound();
  const feature = post.feature ? FEATURE_BY_SLUG[post.feature] : undefined;
  const more = POSTS.filter((p) => p.slug !== post.slug).slice(0, 3);
  return (
    <PageShell>
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'Article', headline: post.title, description: post.summary, datePublished: post.date,
        author: { '@type': 'Organization', name: 'Vyapar Deepam' }, publisher: { '@type': 'Organization', name: 'Vyapar Deepam Consultancy Services' },
        mainEntityOfPage: `https://vyaparadeepam.in/blog/${post.slug}`,
      }} />
      <article className="pt-[124px]">
        <div className="mx-auto max-w-[760px] px-6">
          <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Blog', href: '/blog' }, { label: post.title }]} />
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#17130F]/50">{post.date} · {readMinutes(post.body)} min read</p>
          <h1 className="mt-3 font-display text-[clamp(36px,5vw,64px)] leading-[1.02] tracking-tight">{post.title}</h1>
          <p className="mt-6 text-[19px] leading-[1.55] text-[#17130F]/75">{post.summary}</p>
        </div>
        <div className="mx-auto mt-12 max-w-[960px] px-6">
          {post.shot ? <Shot name={post.shot} sizes="(min-width: 1024px) 960px, 100vw" /> : <Art slug="reports-and-exports" label={post.title} photo={post.photo} />}
        </div>
        <div className="mx-auto mt-16 max-w-[680px] space-y-6 px-6 text-[18px] leading-[1.75] text-[#17130F]/85">
          {post.body.map((para, i) =>
            para.startsWith('## ')
              ? <h2 key={i} className="pt-6 font-display text-[30px] leading-tight text-[#17130F]">{para.slice(3)}</h2>
              : <p key={i}>{para}</p>,
          )}
          {feature && (
            <p className="mt-10 rounded-3xl border border-[#17130F]/10 bg-[#FBF8F2] p-6 text-[16px]">
              In Vyapar Deepam: <Link href={`/features/${feature.slug}`} className="text-[#C8102E] underline underline-offset-4">{feature.name}</Link>. {feature.short}
            </p>
          )}
        </div>
      </article>
      {more.length > 0 && (
        <Band tone="paper">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] opacity-60">More articles</p>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {more.map((p) => (
              <Link key={p.slug} href={`/blog/${p.slug}`} className="rounded-3xl border border-[#17130F]/10 bg-white p-6 hover:border-[#C8102E]">
                <p className="font-display text-[22px] leading-tight">{p.title}</p>
                <p className="mt-2 text-[14px] text-[#17130F]/60">{p.summary}</p>
              </Link>
            ))}
          </div>
        </Band>
      )}
      <ClosingCTA />
    </PageShell>
  );
}
