import { STORE_LIST } from '../data/stores';
import { href } from '../lib/route';
import Logo from './Logo';
import { AFFILIATE_ON } from '../config';

const COLS = [
  ['Stores we compare', STORE_LIST.map((s) => ({ label: s.name, store: s.id }))],
  ['Help', [
    { label: 'How prices are tracked', to: href('how-it-works', 'prices') },
    { label: 'How AI verdicts work', to: href('how-it-works', 'verdicts') },
    { label: 'Price alerts', to: href('alerts') },
    { label: 'Affiliate disclosure', to: href('disclosure') },
    { label: 'Privacy policy', to: href('privacy') },
  ]],
  ['FindIt', [
    { label: 'About', to: href('about') },
    { label: "Today's deals", to: href('deals') },
    { label: 'Your FindIt', to: href('account') },
  ]],
];

export default function Footer({ onStore }) {
  return (
    <footer className="mt-auto bg-black text-white">
      <div className="mx-auto grid max-w-[1240px] gap-10 px-4 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_0.8fr] lg:px-6 lg:py-20">
        <div className="text-center sm:text-left">
          <Logo size={40} onDark wordClass="text-white" className="justify-center sm:justify-start" />
          <p className="mx-auto mt-5 max-w-sm text-sm leading-relaxed text-white/60 sm:mx-0">
            One search, every store. We compare live prices and summarise reviews with AI, so you always buy at the right price from the right shop.
          </p>
        </div>
        {COLS.map(([title, links]) => (
          <div key={title} className="text-center sm:text-left">
            <p className="text-base font-semibold">{title}</p>
            <ul className="mt-4 space-y-3 text-sm text-white/60">
              {links.map((l) => (
                <li key={l.label}>
                  {l.store
                    ? <button onClick={() => onStore(l.store)} className="hover:text-white">{l.label}</button>
                    : <a href={l.to} className="hover:text-white">{l.label}</a>}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10 px-4 py-5 text-center text-xs text-white/45">
        © {new Date().getFullYear()} FindIt. Prices and availability come from the stores and may change.
        {AFFILIATE_ON && <> FindIt may earn a commission from purchases made through store links. <a href={href('disclosure')} className="underline hover:text-white">Learn more</a></>}
      </div>
    </footer>
  );
}
