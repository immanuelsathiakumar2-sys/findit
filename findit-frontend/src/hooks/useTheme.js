import { useEffect, useState } from 'react';

const KEY = 'findit:theme';
const MODES = ['light', 'dark', 'system'];
const mq = () => window.matchMedia?.('(prefers-color-scheme: dark)');

function resolve(mode) {
  if (mode === 'system') return mq()?.matches ? 'dark' : 'light';
  return mode;
}

/** 'light' | 'dark' | 'system'. Writes the resolved theme to <html data-theme>, which tokens.css reads. */
export function useTheme() {
  const [mode, setMode] = useState(() => {
    try { const v = localStorage.getItem(KEY); if (MODES.includes(v)) return v; } catch {}
    return 'system';
  });

  useEffect(() => {
    const apply = () => { document.documentElement.dataset.theme = resolve(mode); };
    apply();
    try { localStorage.setItem(KEY, mode); } catch {}
    if (mode !== 'system') return;
    const m = mq();
    m?.addEventListener?.('change', apply);
    return () => m?.removeEventListener?.('change', apply);
  }, [mode]);

  const cycle = () => setMode((m) => MODES[(MODES.indexOf(m) + 1) % MODES.length]);
  return { mode, resolved: resolve(mode), setMode, cycle };
}
