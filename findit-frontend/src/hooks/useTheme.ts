import { useEffect, useState } from 'react';
import type { ThemeMode } from '../types';

const KEY = 'findit:theme';
const MODES: ThemeMode[] = ['light', 'dark', 'system'];
const mq = () => window.matchMedia?.('(prefers-color-scheme: dark)');

function resolve(mode: ThemeMode): 'light' | 'dark' {
  if (mode === 'system') return mq()?.matches ? 'dark' : 'light';
  return mode;
}

/** 'light' | 'dark' | 'system'. Writes the resolved theme to <html data-theme>, which tokens.css reads. */
export function useTheme() {
  const [mode, setMode] = useState<ThemeMode>(() => {
    try {
      const v = localStorage.getItem(KEY) as ThemeMode | null;
      if (v && MODES.includes(v)) return v;
    } catch {
      /* ignore */
    }
    return 'dark';
  });

  useEffect(() => {
    const apply = () => {
      document.documentElement.dataset.theme = resolve(mode);
    };
    apply();
    try {
      localStorage.setItem(KEY, mode);
    } catch {
      /* ignore */
    }
    if (mode !== 'system') return;
    const m = mq();
    m?.addEventListener?.('change', apply);
    return () => m?.removeEventListener?.('change', apply);
  }, [mode]);

  const cycle = () => setMode((m) => MODES[(MODES.indexOf(m) + 1) % MODES.length]);
  return { mode, resolved: resolve(mode), setMode, cycle };
}
