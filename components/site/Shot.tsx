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
      <figure className={`mx-auto w-full max-w-[290px] ${className}`}>
        <div className="rounded-[38px] border-[1.5px] border-nx-ink bg-nx-ink p-[9px] shadow-[6px_6px_0_#3347FF]">
          <div className="relative overflow-hidden rounded-[29px] bg-white">
            <div className="absolute left-1/2 top-2 z-10 h-[18px] w-20 -translate-x-1/2 rounded-full bg-nx-ink" aria-hidden="true" />
            <Image
              src={s.src}
              width={s.width}
              height={s.height}
              alt={s.alt}
              sizes={sizes ?? '290px'}
              preload={preload}
              className={`block w-full ${crop ? 'aspect-[9/14] object-cover object-top' : 'h-auto'}`}
            />
          </div>
        </div>
      </figure>
    );
  }
  return (
    <figure className={`overflow-hidden rounded-[16px] border-[1.5px] border-nx-ink bg-white shadow-[7px_7px_0_#0B1026] ${className}`}>
      <div className="flex items-center gap-2 border-b-[1.5px] border-nx-ink bg-nx-gold px-3.5 py-2" aria-hidden="true">
        <span className="h-2.5 w-2.5 rounded-full border border-nx-ink bg-white" />
        <span className="h-2.5 w-2.5 rounded-full border border-nx-ink bg-white" />
        <span className="h-2.5 w-2.5 rounded-full border border-nx-ink bg-white" />
        <span className="ml-3 hidden min-w-0 flex-1 truncate rounded-md border border-nx-ink bg-white px-3 py-0.5 text-[11.5px] font-semibold text-nx-ink/70 sm:block">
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
