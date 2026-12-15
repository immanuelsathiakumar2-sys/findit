import { useEffect, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, type LucideIcon } from 'lucide-react';
import { cx } from '../lib/format';
import { ROUTES } from '../lib/route';

interface PageProps {
  crumb: string;
  title: string;
  intro?: string;
  children: ReactNode;
  narrow?: boolean;
  actions?: ReactNode;
}

/** Shared page frame: breadcrumb, light+semibold heading, intro. */
export function Page({ crumb, title, intro, children, narrow, actions }: PageProps) {
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [title]);
  return (
    <main className={cx('mx-auto w-full flex-1 px-4 pb-20 lg:px-6', narrow ? 'max-w-[820px]' : 'max-w-[1240px]')}>
      <nav className="flex items-center gap-2 py-6 text-xs text-ink-subtle sm:py-7" aria-label="Breadcrumb">
        <Link to={ROUTES.home} className="hover:text-ink">
          Home
        </Link>
        <ChevronRight size={13} />
        <span className="text-ink-muted">{crumb}</span>
      </nav>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="text-3xl font-light tracking-tight text-ink sm:text-[40px]">{title}</h1>
          {intro && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted sm:text-base">{intro}</p>}
        </div>
        {actions}
      </div>
      <div className="mt-8">{children}</div>
    </main>
  );
}

interface EmptyProps {
  icon: LucideIcon;
  title: string;
  body: string;
  children?: ReactNode;
}

export function Empty({ icon: Icon, title, body, children }: EmptyProps) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-border bg-surface px-6 py-16 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl border border-border bg-surface-2 text-ink">
        <Icon size={28} strokeWidth={1.5} />
      </span>
      <h2 className="mt-5 text-xl font-medium text-ink">{title}</h2>
      <p className="mt-1.5 max-w-sm text-sm text-ink-muted">{body}</p>
      {children && <div className="mt-6 flex flex-wrap justify-center gap-2">{children}</div>}
    </div>
  );
}

export function Prose({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8 space-y-4 text-[15px] leading-relaxed text-ink-muted [&_a]:text-ink [&_a]:underline [&_b]:text-ink [&_h2]:pt-6 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_ul]:space-y-1.5">
      {children}
    </div>
  );
}
