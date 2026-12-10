import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { POSTS } from '@/lib/marketing/posts';
import { FEATURE_BY_SLUG } from '@/lib/marketing/catalog';
import { PageShell, Band, ClosingCTA, Breadcrumbs, JsonLd } from '@/components/site/PageShell';
import { Art } from '@/components/site/Art';
import { Shot } from '@/components/site/Shot';
import { SITE_URL } from '@/lib/constants';

export function generateStaticParams() {
  return POSTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = POSTS.find((p) => p.slug === slug);
  return post
    ? { title: `${post.title} | Bill Nexa`, description: post.summary, alternates: { canonical: `/blog/${post.slug}` }, openGraph: { type: 'article', title: post.title, description: post.summary, ...(post.shot ? { images: [`/site/shots/${post.shot}.webp`] } : {}) } }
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
        author: { '@type': 'Organization', name: 'Bill Nexa' }, publisher: { '@type': 'Organization', name: 'Glowvai' },
        mainEntityOfPage: `${SITE_URL}/blog/${post.slug}`,
      }} />
      <article>
        <header className="nx-gridbg border-b-[1.5px] border-nx-ink pb-12 pt-[136px]">
          <div className="mx-auto max-w-[1040px] px-5 lg:px-10">
            <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Blog', href: '/blog' }, { label: post.title }]} />
            <p className="nx-rise flex flex-wrap items-center gap-2 text-[13.5px] font-semibold"><span className="nx-chip">{post.date}</span><span className="nx-chip">{readMinutes(post.body)} min read</span></p>
            <h1 className="nx-rise mt-6 text-[clamp(34px,5.4vw,72px)] font-extrabold leading-[0.98]">{post.title}</h1>
            <p className="mt-6 max-w-[760px] border-l-[4px] border-nx-gold pl-5 text-[19px] leading-[1.55] text-nx-ink/80">{post.summary}</p>
          </div>
        </header>
        <div className="mx-auto mt-12 max-w-[960px] px-5">
          <div className="relative">
            <div className="absolute -bottom-3 -right-3 hidden h-full w-full rounded-[18px] bg-nx-blue sm:block" aria-hidden="true" />
            <div className="relative">{post.shot ? <Shot name={post.shot} sizes="(min-width: 1024px) 960px, 100vw" /> : <Art slug="reports-and-exports" label={post.title} photo={post.photo} />}</div>
          </div>
        </div>
        <div className="mx-auto mt-16 max-w-[680px] space-y-6 px-5 text-[18px] leading-[1.75] text-nx-ink/85">
          {post.body.map((para, i) =>
            para.startsWith('## ')
              ? <h2 key={i} className="flex items-start gap-3 pt-8 text-[clamp(24px,3vw,32px)] font-extrabold leading-tight text-nx-ink"><span className="mt-2 h-4 w-4 shrink-0 rotate-45 border-[1.5px] border-nx-ink bg-nx-gold" aria-hidden="true" />{para.slice(3)}</h2>
              : <p key={i}>{para}</p>,
          )}
          {feature && (
            <p className="nx-card mt-10 !bg-nx-gold-tint p-6 text-[16px] !shadow-[5px_5px_0_#FFB81C]">
              In Bill Nexa: <Link href={`/features/${feature.slug}`} className="font-semibold text-nx-blue underline underline-offset-4">{feature.name}</Link>. {feature.short}
            </p>
          )}
        </div>
      </article>
      {more.length > 0 && (
        <Band tone="dark">
          <p className="nx-kicker">More articles</p>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {more.map((p) => (
              <Link key={p.slug} href={`/blog/${p.slug}`} className="group rounded-[18px] border-[1.5px] border-white/80 p-6 shadow-[5px_5px_0_#FFB81C] transition-transform hover:-translate-y-1">
                <p className="font-head text-[22px] font-bold leading-tight">{p.title}</p>
                <p className="mt-2 text-[14.5px] text-white/75">{p.summary}</p>
              </Link>
            ))}
          </div>
        </Band>
      )}
      <ClosingCTA />
    </PageShell>
  );
}
