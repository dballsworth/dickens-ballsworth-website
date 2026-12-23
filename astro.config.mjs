// @ts-check
import { defineConfig } from 'astro/config';
import netlify from '@astrojs/netlify';

// Bake this into both static pages and the on-demand Netlify calendar.
const review = process.env.PRIVATE_PREVIEW === 'true' ||
  ['deploy-preview', 'branch-deploy', 'dev'].includes(process.env.CONTEXT ?? '');

export default defineConfig({
  site: 'https://dickensandballsworth.com',
  adapter: netlify(),
  vite: {
    // Keep the calendar parser, time zones and HTML sanitizer inside the function bundle.
    ssr: { noExternal: true },
    define: { 'import.meta.env.PUBLIC_REVIEW_BUILD': JSON.stringify(review) },
  },
  compressHTML: true,
  build: {
    inlineStylesheets: 'auto'
  }
});
