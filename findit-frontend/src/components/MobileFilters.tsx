import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface MobileFiltersProps {
  open: boolean;
  onClose: () => void;
  onClear: () => void;
  resultCount: number;
  children: ReactNode;
}

/** Bottom slide-over drawer that hosts the filter panel on small screens. */
export default function MobileFilters({ open, onClose, onClear, resultCount, children }: MobileFiltersProps) {
  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Filters">
      <div className="absolute inset-0 animate-fade-in bg-navy/50" onClick={onClose} />
      <div className="absolute inset-x-0 bottom-0 flex max-h-[88vh] animate-slide-up flex-col rounded-t-xl bg-surface shadow-pop">
        <div className="mx-auto mt-2 h-1 w-10 rounded-pill bg-border" />
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <h2 className="text-base font-semibold">Filters</h2>
          <div className="flex items-center gap-1">
            <button onClick={onClear} className="btn-ghost text-xs">
              Clear all
            </button>
            <button onClick={onClose} className="btn-ghost h-9 w-9 p-0" aria-label="Close filters">
              <X size={18} />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-4">{children}</div>
        <div className="border-t border-border p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button onClick={onClose} className="btn-primary w-full py-3">
            Show {resultCount} results
          </button>
        </div>
      </div>
    </div>
  );
}
