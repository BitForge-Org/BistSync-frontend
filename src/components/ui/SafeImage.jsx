import { useEffect, useState } from 'react';
import { resolveAssetUrl } from '../../utils/assets';

const FOOD_PLACEHOLDER_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" fill="none">
      <rect width="120" height="120" rx="20" fill="#FEF3C7"/>
      <circle cx="60" cy="62" r="32" fill="#FDE68A" stroke="#D97706" stroke-width="3"/>
      <circle cx="60" cy="62" r="22" fill="#FFFBEB"/>
      <path d="M44 40v18m0 0v26m-5-44v13a5 5 0 0 0 10 0V40m28 0c4 8 4 17 0 24v20" stroke="#B45309" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`
  );

const CAFE_PLACEHOLDER_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" fill="none">
      <rect width="120" height="120" rx="20" fill="#FFEDD5"/>
      <path d="M32 52h44v22a18 18 0 0 1-18 18H50a18 18 0 0 1-18-18V52Z" fill="#FFF7ED" stroke="#D97706" stroke-width="3.5"/>
      <path d="M76 56h8a9 9 0 0 1 0 18h-8" stroke="#D97706" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M45 33c0 6-4 8-4 13m14-16c0 6-4 8-4 13m14-10c0 6-4 8-4 13" stroke="#B45309" stroke-width="3" stroke-linecap="round"/>
    </svg>`
  );

export default function SafeImage({
  src,
  alt = 'Image',
  kind = 'food',
  variant,
  className = '',
  fallbackSrc = null,
}) {
  const [errored, setErrored] = useState(false);
  const resolved = resolveAssetUrl(src);

  useEffect(() => {
    setErrored(false);
  }, [resolved]);

  const resolvedKind = variant || kind || 'food';
  const placeholder =
    fallbackSrc || (resolvedKind === 'cafe' ? CAFE_PLACEHOLDER_SVG : FOOD_PLACEHOLDER_SVG);
  const activeSrc = !resolved || errored ? placeholder : resolved;

  return (
    <img
      src={activeSrc}
      alt={alt}
      loading="lazy"
      onError={() => {
        if (!errored) setErrored(true);
      }}
      className={className}
    />
  );
}
