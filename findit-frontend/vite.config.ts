import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';
import tailwindConfig from './tailwind.config.ts';

// `npm run build:single` emits one self-contained index.html (handy for sharing a preview).
// `npm run dev:live` / `build:live` (mode "live") turn on live store data;
// in dev and preview, /api is proxied to the FindIt backend (../findit-backend, Spring Boot, port 8787).
// On Vercel the site is on another domain than the API, so it calls the Render API directly
// (VITE_API_BASE overrides it, e.g. set in Vercel's Environment Variables).
const RENDER_API = 'https://findit-813y.onrender.com';
const apiBase = process.env.VITE_API_BASE ?? (process.env.VERCEL ? RENDER_API : '');
const api = { '/api': { target: process.env.FINDIT_API || 'http://localhost:8787', changeOrigin: true } };

export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === 'single' ? [viteSingleFile(), inlineFavicon()] : [])],
  css: {
    postcss: {
      plugins: [tailwindcss(tailwindConfig), autoprefixer()],
    },
  },
  // VITE_API_BASE (env var) points the frontend at an API on another domain
  define:
    mode === 'live'
      ? {
          'import.meta.env.VITE_LIVE_DATA': JSON.stringify('1'),
          'import.meta.env.VITE_API_BASE': JSON.stringify(apiBase),
        }
      : {},
  server: { proxy: api },
  preview: { proxy: api },
}));

// viteSingleFile leaves <link rel="icon"> pointing at a file; inline it so the preview is truly one file.
function inlineFavicon(): Plugin {
  return {
    name: 'inline-favicon',
    enforce: 'post',
    generateBundle(_, bundle) {
      const html = Object.values(bundle).find((f) => f.fileName.endsWith('.html'));
      if (!html || html.type !== 'asset') return;
      for (const [name, f] of Object.entries(bundle)) {
        if (f.type !== 'asset') continue;
        const mime = name.endsWith('.svg') ? 'image/svg+xml' : name.endsWith('.png') ? 'image/png' : null;
        if (!mime || !String(html.source).includes(name)) continue;
        html.source = String(html.source).replace(
          `./${name}`,
          `data:${mime};base64,${Buffer.from(f.source).toString('base64')}`,
        );
        delete bundle[name];
      }
    },
  };
}
