import React from 'react';
import Image from 'next/image';
import { shot, type ShotName } from '@/lib/marketing/shots';
import { SITE_URL } from '@/lib/constants';

// A real screenshot of the app, framed as a browser window (desktop screens) or a phone (guest and phone screens).
export function Shot({
  name,
  className = '',
  sizes,
  preload = false,
  crop = false,
}: {
  name: ShotName;
  className?: string;
  sizes?: string;
  preload?: boolean;
  // Show only the top of the screen at a fixed shape, for cards.
  crop?: boolean;
}) {
  const s = shot(name);
  if (s.kind === 'phone') {
    return (
      <figure className={`mx-auto w-full max-w-[300px] ${className}`}>
        <div className="rounded-[44px] bg-[#17130F] p-[10px] shadow-[0_40px_70px_-30px_rgba(23,19,15,0.55)]">
          <div className="relative overflow-hidden rounded-[34px] bg-white">
            <div className="absolute left-1/2 top-2 z-10 h-5 w-24 -translate-x-1/2 rounded-full bg-[#17130F]" aria-hidden="true" />
            <Image
              src={s.src}
              width={s.width}
              height={s.height}
              alt={s.alt}
              sizes={sizes ?? '300px'}
              preload={preload}
              className={`block w-full ${crop ? 'aspect-[9/14] object-cover object-top' : 'h-auto'}`}
            />
          </div>
        </div>
      </figure>
    );
  }
  return (
    <figure className={`overflow-hidden rounded-[20px] border border-[#17130F]/12 bg-white shadow-[0_40px_80px_-40px_rgba(23,19,15,0.45)] ${className}`}>
      <div className="flex items-center gap-2 border-b border-[#17130F]/10 bg-[#F6F2EA] px-4 py-2.5" aria-hidden="true">
        <span className="h-2.5 w-2.5 rounded-full bg-[#E8553F]/70" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#E8B23F]/70" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#5FAE6B]/70" />
        <span className="ml-3 hidden min-w-0 flex-1 truncate rounded-full bg-white px-3 py-1 font-mono text-[11px] text-[#17130F]/50 sm:block">
          {new URL(SITE_URL).host}{s.path}
        </span>
      </div>
      <Image
        src={s.src}
        width={s.width}
        height={s.height}
        alt={s.alt}
        sizes={sizes ?? '(min-width: 1024px) 50vw, 100vw'}
        preload={preload}
        className={`block w-full ${crop ? 'aspect-[16/10] object-cover object-left-top' : 'h-auto'}`}
      />
    </figure>
  );
}
