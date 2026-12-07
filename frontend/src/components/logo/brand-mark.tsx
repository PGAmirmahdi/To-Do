'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { usePathname } from 'next/navigation';

const motionPreference = '(prefers-reduced-motion: no-preference)';
let motionRequest: Promise<Blob> | undefined;

function getMotion() {
  motionRequest ??= fetch('/assets/brand/td-logo-once.webp')
    .then((response) => {
      if (!response.ok) throw new Error('Logo motion could not be loaded');
      return response.blob();
    })
    .catch((error) => {
      motionRequest = undefined;
      throw error;
    });

  return motionRequest;
}

type BrandMarkProps = {
  alt?: string;
  loading?: boolean;
  size?: number;
};

export function BrandMark({ loading = false, ...props }: BrandMarkProps) {
  const pathname = usePathname();

  return loading
    ? <BrandImage {...props} motion="/assets/brand/td-logo-loading.webp" />
    : <PageBrandMark key={pathname} {...props} />;
}

function PageBrandMark(props: BrandMarkProps) {
  const element = useRef<HTMLPictureElement>(null);
  const [motion, setMotion] = useState<string>();

  useEffect(() => {
    const picture = element.current;
    if (!picture || !window.matchMedia(motionPreference).matches) return;

    let active = true;
    let url: string | undefined;
    let observer: IntersectionObserver | undefined;

    const play = () => {
      void getMotion().then((blob) => {
        if (!active) return;
        // A fresh object URL starts playback even after a client-side navigation.
        url = URL.createObjectURL(blob);
        setMotion(url);
      }).catch(() => {
        // The static logo remains visible if the animation cannot be loaded.
      });
    };

    const whenVisible = () => {
      if (typeof IntersectionObserver === 'undefined') {
        play();
        return;
      }

      observer = new IntersectionObserver(([entry]) => {
        if (!entry?.isIntersecting || getComputedStyle(picture).visibility === 'hidden') return;
        observer?.disconnect();
        play();
      });
      observer.observe(picture);
    };

    if (document.readyState === 'complete') whenVisible();
    else window.addEventListener('load', whenVisible, { once: true });

    return () => {
      active = false;
      window.removeEventListener('load', whenVisible);
      observer?.disconnect();
      if (url) URL.revokeObjectURL(url);
    };
  }, []);

  return <BrandImage {...props} element={element} motion={motion} onError={() => setMotion(undefined)} />;
}

function BrandImage({
  alt = '',
  size = 40,
  element,
  motion,
  onError,
}: BrandMarkProps & {
  element?: React.Ref<HTMLPictureElement>;
  motion?: string;
  onError?: () => void;
}) {
  return (
    <picture ref={element} style={{ display: 'block' }}>
      {motion && <source media={motionPreference} srcSet={motion} type="image/webp" />}
      <Image
        alt={alt}
        src="/assets/brand/td-logo.png"
        width={size}
        height={size}
        loading="eager"
        unoptimized
        onError={motion ? onError : undefined}
        style={{ display: 'block', objectFit: 'contain' }}
      />
    </picture>
  );
}
