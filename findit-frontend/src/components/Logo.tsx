import { useId } from 'react';
import { cx } from '../lib/format';

const STOPS = [0.08, 0.36, 0.58, 0.72, 1];

interface LogoMarkProps {
  size?: number;
  className?: string;
  onDark?: boolean;
}

export function LogoMark({ size = 36, className, onDark = false }: LogoMarkProps) {
  const id = useId().replace(/:/g, '');
  const gUrl = `url(#g${id})`;
  const cUrl = `url(#c${id})`;
  return (
    <svg viewBox="0 0 66 76" height={size} width={(size * 66) / 76} className={cx('shrink-0', className)} aria-hidden="true">
      <defs>
        <linearGradient id={`g${id}`} gradientUnits="userSpaceOnUse" x1="6" y1="4" x2="60" y2="74">
          {STOPS.map((o, i) => (
            <stop key={o} offset={o} style={{ stopColor: `var(${onDark ? '--logo-dark-' : '--logo-'}${i + 1})` }} />
          ))}
        </linearGradient>
        <mask id={`c${id}`} maskUnits="userSpaceOnUse" x="0" y="0" width="66" height="76">
          <rect width="66" height="76" fill="#fff" />
          <path d="M38 50 L70 82" stroke="#000" strokeWidth="15" />
        </mask>
      </defs>
      <g fill="none" stroke={gUrl} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 25.5 V14.5 A12 12 0 0 1 45 14.5 V20 C45 27.5 39.5 32.3 33 32.3 C25.3 32.3 19.5 38.4 19.5 46 A13.5 13.5 0 1 0 40.5 34.6" />
        <g mask={cUrl}>
          <path d="M39.5 19 H16.2 Q12 19 11.5 23.2 L6.2 64.8 Q5.6 71.5 12 71.5 H60" />
          <path d="M48.5 19 H51.8 Q56.4 19 56.9 23.4 L61.2 70" />
        </g>
        <path d="M2 38 H13.6" />
        <path d="M42.6 55.6 L50 63" strokeLinecap="butt" />
        <path d="M50.6 63.6 L57.6 70.6" strokeWidth="8.5" />
      </g>
      <path fill={gUrl} d="M33 40 C33.7 43.9 35.1 45.3 39 46 C35.1 46.7 33.7 48.1 33 52 C32.3 48.1 30.9 46.7 27 46 C30.9 45.3 32.3 43.9 33 40Z" />
    </svg>
  );
}

const FIND =
  'M11.60 0.0V-52.80Q11.60 -58.7 14.25 -63.45Q16.90 -68.2 21.70 -70.95Q26.5 -73.7 33.1 -73.7Q38.1 -73.7 41.85 -72.05Q45.6 -70.4 48.40 -67.5L38.80 -57.90Q37.80 -58.90 36.55 -59.45Q35.30 -60.0 33.6 -60.0Q30.5 -60.0 28.70 -58.2Q26.90 -56.40 26.90 -53.30V0.0ZM0.9 -35.6V-48.6H40.90V-35.6ZM47.0 0.0V-48.6H62.30V0.0ZM54.7 -55.30Q51.1 -55.30 48.75 -57.75Q46.40 -60.2 46.40 -63.7Q46.40 -67.3 48.75 -69.7Q51.1 -72.10 54.7 -72.10Q58.3 -72.10 60.6 -69.7Q62.90 -67.3 62.90 -63.7Q62.90 -60.2 60.6 -57.75Q58.3 -55.30 54.7 -55.30ZM103.2 0.0V-27.70Q103.2 -31.5 100.85 -33.85Q98.5 -36.2 94.9 -36.2Q92.4 -36.2 90.5 -35.15Q88.60 -34.1 87.5 -32.15Q86.4 -30.20 86.4 -27.70L80.5 -30.6Q80.5 -36.30 83.0 -40.60Q85.5 -44.90 89.95 -47.25Q94.4 -49.6 100.0 -49.6Q105.4 -49.6 109.55 -47.05Q113.7 -44.5 116.1 -40.3Q118.5 -36.1 118.5 -31.1V0.0ZM71.10 0.0V-48.6H86.4V0.0ZM147.0 1.0Q140.10 1.0 134.75 -2.30Q129.4 -5.60 126.35 -11.3Q123.30 -17.0 123.30 -24.3Q123.30 -31.6 126.35 -37.3Q129.4 -43.0 134.75 -46.3Q140.10 -49.6 147.0 -49.6Q152.0 -49.6 156.05 -47.7Q160.10 -45.80 162.75 -42.45Q165.4 -39.1 165.70 -34.80V-14.3Q165.4 -10.0 162.8 -6.55Q160.20 -3.1 156.10 -1.05Q152.0 1.0 147.0 1.0ZM149.70 -12.8Q153.0 -12.8 155.4 -14.25Q157.8 -15.70 159.20 -18.3Q160.60 -20.90 160.60 -24.3Q160.60 -27.70 159.25 -30.25Q157.9 -32.80 155.45 -34.30Q153.0 -35.80 149.8 -35.80Q146.60 -35.80 144.15 -34.30Q141.70 -32.80 140.25 -30.20Q138.8 -27.6 138.8 -24.3Q138.8 -21.0 140.20 -18.4Q141.60 -15.8 144.10 -14.3Q146.60 -12.8 149.70 -12.8ZM175.0 0.0H160.0V-13.10L162.3 -24.90L159.70 -36.7V-72.60H175.0Z';
const IT =
  'M183.8 0.0V-48.6H199.10V0.0ZM191.5 -55.30Q187.9 -55.30 185.55 -57.75Q183.20 -60.2 183.20 -63.7Q183.20 -67.3 185.55 -69.7Q187.9 -72.10 191.5 -72.10Q195.1 -72.10 197.4 -69.7Q199.70 -67.3 199.70 -63.7Q199.70 -60.2 197.4 -57.75Q195.1 -55.30 191.5 -55.30ZM214.8 0.0V-68.7H230.1V0.0ZM203.8 -35.6V-48.6H241.1V-35.6Z';

interface LogoWordProps {
  height?: number;
  className?: string;
}

/** Wordmark as outlines (Outfit Bold), so it renders identically everywhere without loading a font. */
export function LogoWord({ height = 22, className }: LogoWordProps) {
  return (
    <svg viewBox="0 -76 242.4 78" height={height} width={(height * 242.4) / 78} className={className} aria-hidden="true">
      <path fill="currentColor" d={FIND} />
      <path fill="rgb(var(--color-logo))" d={IT} />
    </svg>
  );
}

interface LogoProps {
  size?: number;
  className?: string;
  wordClass?: string;
  onDark?: boolean;
  compact?: boolean;
}

export default function Logo({ size = 36, className, wordClass = 'text-ink', onDark = false, compact = false }: LogoProps) {
  return (
    <span className={cx('inline-flex items-center gap-2', className)} role="img" aria-label="FindIt">
      <LogoMark size={size} onDark={onDark} />
      <LogoWord height={Math.round(size * 0.62)} className={cx(wordClass, compact && 'hidden min-[420px]:block')} />
    </span>
  );
}
