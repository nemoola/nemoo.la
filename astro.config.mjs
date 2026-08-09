// @ts-check
import { defineConfig, fontProviders } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  fonts: [
    {
      provider: fontProviders.google(),
      name: 'Noto Sans JP',
      cssVariable: '--font-noto-sans-jp',
      weights: ['100 900'],
      styles: ['normal'],
      fallbacks: ['sans-serif']
    },
    {
      provider: fontProviders.google(),
      name: 'Noto Sans Mono',
      cssVariable: '--font-noto-sans-mono',
      weights: ['100 900'],
      styles: ['normal'],
      fallbacks: ['monospace']
    }
  ],
  vite: {
    plugins: [tailwindcss()]
  }
});
