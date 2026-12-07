import Image from 'next/image';

type BrandMarkProps = {
  alt?: string;
  animated?: boolean;
  size?: number;
};

export function BrandMark({ alt = '', animated = false, size = 40 }: BrandMarkProps) {
  const image = (
    <Image
      alt={alt}
      src="/assets/brand/td-logo.png"
      width={size}
      height={size}
      loading="eager"
      unoptimized
      style={{ display: 'block', objectFit: 'contain' }}
    />
  );

  if (!animated) return image;

  return (
    <picture>
      <source
        media="(prefers-reduced-motion: no-preference)"
        srcSet="/assets/brand/td-logo-loading.webp"
        type="image/webp"
      />
      {image}
    </picture>
  );
}
