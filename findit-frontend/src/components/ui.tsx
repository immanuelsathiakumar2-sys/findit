import { useState, type CSSProperties, type ReactNode } from 'react';
import { Star } from 'lucide-react';
import { STORES } from '../data/stores';
import { cx } from '../lib/format';
import type { Product, StoreId } from '../types';

interface StoreBadgeProps {
  id: StoreId;
  size?: 'xs' | 'sm' | 'lg';
  className?: string;
}

export function StoreBadge({ id, size = 'sm', className }: StoreBadgeProps) {
  const s = STORES[id];
  const dim = size === 'lg' ? 'h-8 w-8 text-[11px]' : size === 'xs' ? 'h-4 w-4 text-[8px]' : 'h-5 w-5 text-[9px]';
  const base = cx(
    dim,
    'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[4px] ring-1 ring-inset ring-ink/10',
    className,
  );
  if (s.logoUrl) return <img src={s.logoUrl} alt={s.name} className={cx(base, 'object-contain')} />;
  if (s.glyph) {
    const pad = `${s.glyph.pad * 100}%`;
    return (
      <span className={base} style={{ background: s.bg }} title={s.name} aria-hidden>
        <svg viewBox={s.glyph.viewBox} style={{ width: `calc(100% - 2 * ${pad})`, height: `calc(100% - 2 * ${pad})` }}>
          <path d={s.glyph.d} fill={s.fg} />
        </svg>
      </span>
    );
  }
  return (
    <span
      aria-hidden
      title={s.name}
      className={cx(base, 'font-extrabold leading-none tracking-tight')}
      style={{ background: s.bg, color: s.fg }}
    >
      {s.short}
    </span>
  );
}

interface StarsProps {
  value: number;
  size?: number;
  className?: string;
}

export function Stars({ value, size = 14, className }: StarsProps) {
  return (
    <span className={cx('inline-flex items-center', className)} aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, value - (i - 1)));
        return (
          <span key={i} className="relative inline-block" style={{ width: size, height: size }}>
            <Star size={size} className="absolute inset-0 text-border" fill="currentColor" strokeWidth={0} />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star size={size} className="text-star" fill="currentColor" strokeWidth={0} />
            </span>
          </span>
        );
      })}
    </span>
  );
}

interface SectionTitleProps {
  lead: string;
  highlight: string;
  right?: ReactNode;
}

/** Heading in the reference style: "Grab the best deal on <Blue>Laptops</Blue>" with a blue underline. */
export function SectionTitle({ lead, highlight, right }: SectionTitleProps) {
  return (
    <div className="flex items-end justify-between border-b border-border">
      <h2 className="relative pb-2.5 text-base font-semibold text-ink-muted sm:text-lg">
        {lead} <span className="text-brand">{highlight}</span>
        <span className="absolute -bottom-px left-0 h-[3px] w-full rounded-pill bg-brand" />
      </h2>
      {right && <div className="pb-2">{right}</div>}
    </div>
  );
}

interface ProductImageProps {
  product: Product;
  className?: string;
  style?: CSSProperties;
  index?: number;
  fit?: 'cover' | 'contain';
  pad?: string;
}

/** Generated device illustration, used when a product has no image URL. */
export function ProductImage({ product, className, style, index = 0, fit = 'cover', pad = '' }: ProductImageProps) {
  const [failed, setFailed] = useState(false);
  const photo = product.images?.[index]?.src || (index === 0 ? product.image : undefined);
  if (photo && !failed) {
    return (
      <img
        src={photo}
        alt={product.title}
        onError={() => setFailed(true)}
        loading="lazy"
        decoding="async"
        style={style}
        className={cx(fit === 'cover' ? 'object-cover' : 'object-contain', className)}
      />
    );
  }
  return <ProductArt product={product} className={cx(className, pad)} style={style} />;
}

interface ProductArtProps {
  product: Product;
  className?: string;
  style?: CSSProperties;
}

/** Generated device illustration, used when a product has no photo (or the photo fails to load). */
function ProductArt({ product, className, style }: ProductArtProps) {
  const [c1, c2] = product.color;
  const gid = `g-${product.id}`;
  if (product.kind === 'phone') {
    return (
      <svg viewBox="0 0 200 150" className={className} style={style} role="img" aria-label={product.title}>
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={c1} />
            <stop offset="1" stopColor={c2} />
          </linearGradient>
        </defs>
        <rect x="74" y="10" width="56" height="128" rx="10" fill="#1b1d21" />
        <rect x="77" y="13" width="50" height="122" rx="8" fill={`url(#${gid})`} />
        <circle cx="102" cy="20" r="2.5" fill="#0b0c0e" />
        <rect x="84" y="102" width="36" height="5" rx="2.5" fill="#fff" opacity=".55" />
        <rect x="90" y="111" width="24" height="4" rx="2" fill="#fff" opacity=".35" />
      </svg>
    );
  }
  if (product.kind === 'audio') {
    return (
      <svg viewBox="0 0 200 150" className={className} style={style} role="img" aria-label={product.title}>
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={c1} />
            <stop offset="1" stopColor={c2} />
          </linearGradient>
        </defs>
        <path d="M60 90 V70 a40 40 0 0 1 80 0 V90" fill="none" stroke={c2} strokeWidth="9" strokeLinecap="round" />
        <rect x="48" y="78" width="26" height="46" rx="12" fill={`url(#${gid})`} />
        <rect x="126" y="78" width="26" height="46" rx="12" fill={`url(#${gid})`} />
        <rect x="54" y="88" width="6" height="26" rx="3" fill="#fff" opacity=".18" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 200 150" className={className} style={style} role="img" aria-label={product.title}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={c1} />
          <stop offset="1" stopColor={c2} />
        </linearGradient>
        <linearGradient id={`${gid}-s`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0f2740" />
          <stop offset=".55" stopColor={product.screen || '#0b6e99'} />
          <stop offset="1" stopColor="#9fdcf5" />
        </linearGradient>
      </defs>
      <rect x="38" y="22" width="124" height="82" rx="6" fill={`url(#${gid})`} />
      <rect x="43" y="27" width="114" height="72" rx="3" fill={`url(#${gid}-s)`} />
      <path d="M43 99 L157 27 L157 99 Z" fill="#fff" opacity=".06" />
      <path d="M24 106 H176 L168 116 H32 Z" fill={`url(#${gid})`} />
      <rect x="86" y="106" width="28" height="3" rx="1.5" fill="#000" opacity=".15" />
    </svg>
  );
}

interface CheckboxProps {
  checked: boolean;
  onChange: () => void;
  children: ReactNode;
  className?: string;
  count?: number;
}

export function Checkbox({ checked, onChange, children, className, count }: CheckboxProps) {
  return (
    <label className={cx('group flex cursor-pointer items-center gap-2.5 py-1 text-sm text-ink', className)}>
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={onChange} />
      <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border border-ink-subtle/60 bg-surface transition peer-checked:border-brand peer-checked:bg-brand peer-focus-visible:ring-2 peer-focus-visible:ring-brand/30">
        <svg viewBox="0 0 12 12" className={cx('h-3 w-3 text-brand-ink', checked ? 'opacity-100' : 'opacity-0')}>
          <path d="M2.5 6.2 5 8.5 9.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span className="flex min-w-0 flex-1 items-center gap-2">{children}</span>
      {count != null && <span className="text-xs text-ink-subtle">{count}</span>}
    </label>
  );
}
