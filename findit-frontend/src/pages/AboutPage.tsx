import { Link } from 'react-router-dom';
import { ChevronRight, Search, ShieldCheck, Sparkles, Store, LineChart, type LucideIcon } from 'lucide-react';
import { Page, Prose } from './PageShell';
import { STORE_LIST } from '../data/stores';
import { routePath } from '../lib/route';
import { AFFILIATE_ON } from '../config';

export default function AboutPage() {
  const steps: Array<[LucideIcon, string, string]> = [
    [Search, 'You search once', 'Type what you want, or browse a category with filters.'],
    [Store, 'We check every store', `FindIt asks ${STORE_LIST.map((s) => s.name).join(', ')} at the same time.`],
    [Sparkles, 'We sum it up', 'Same products are matched across stores and reviews are summarised into a short verdict.'],
    [LineChart, 'You buy at the right price', 'See the lowest price, its history, and set an alert for the price you want.'],
  ];

  return (
    <Page
      crumb="About"
      title="One search. Every store."
      intro="FindIt compares prices and reviews across India's biggest online stores, so you don't need ten tabs open to find the best deal."
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map(([Icon, t, b], i) => (
          <div key={t} className="rounded-2xl border border-border bg-surface p-5">
            <div className="flex items-center justify-between">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface-2 text-ink">
                <Icon size={18} strokeWidth={1.6} />
              </span>
              <span className="text-xs font-semibold tabular-nums text-ink-subtle">0{i + 1}</span>
            </div>
            <h2 className="mt-5 text-base font-semibold text-ink">{t}</h2>
            <p className="mt-1 text-sm text-ink-muted">{b}</p>
          </div>
        ))}
      </div>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
        <Prose>
          <h2 className="!pt-0">Why FindIt</h2>
          <p>
            The same laptop can cost thousands of rupees more on one store than another, and prices move every week. Reading hundreds of reviews to find out if a product is any good takes even longer. FindIt does both jobs for you in one search.
          </p>
          <p>
            We're independent: no store pays to rank higher. Results are ordered by how well they match your search, and you can sort by price, rating or number of reviews.
          </p>
          {AFFILIATE_ON && (
            <>
              <h2>How we make money</h2>
              <p>
                When you buy through a link on FindIt, the store may pay us a small commission. You pay the same price. Read the{' '}
                <Link to={routePath('disclosure')}>affiliate disclosure</Link>.
              </p>
            </>
          )}
        </Prose>
        <div className="space-y-3">
          <Link to={routePath('how-it-works', 'prices')} className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-4 transition hover:border-ink/35">
            <LineChart size={18} className="text-ink" />
            <span className="flex-1 text-sm font-medium text-ink">How prices are tracked</span>
            <ChevronRight size={16} className="text-ink-subtle" />
          </Link>
          <Link to={routePath('how-it-works', 'verdicts')} className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-4 transition hover:border-ink/35">
            <Sparkles size={18} className="text-accent" />
            <span className="flex-1 text-sm font-medium text-ink">How AI verdicts work</span>
            <ChevronRight size={16} className="text-ink-subtle" />
          </Link>
          <Link to={routePath('privacy')} className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-4 transition hover:border-ink/35">
            <ShieldCheck size={18} className="text-ink" />
            <span className="flex-1 text-sm font-medium text-ink">Privacy policy</span>
            <ChevronRight size={16} className="text-ink-subtle" />
          </Link>
        </div>
      </div>
    </Page>
  );
}
