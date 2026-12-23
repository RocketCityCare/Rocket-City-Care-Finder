// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';

export default defineConfig({
  output: 'server',
  adapter: cloudflare(),
  site: process.env.PUBLIC_SITE_URL || 'https://rocket-city-care-finder.rocketcitycare.workers.dev',
  trailingSlash: 'never',
  security: {
    checkOrigin: true,
  },
});
