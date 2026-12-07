import type { NextConfig } from 'next';
import { fileURLToPath } from 'node:url';

const backend = (process.env.LARAVEL_API_URL ?? 'http://127.0.0.1:8000').replace(/\/$/, '');

const config: NextConfig = {
  poweredByHeader: false,
  turbopack: { root: fileURLToPath(new URL('.', import.meta.url)) },
  outputFileTracingRoot: fileURLToPath(new URL('.', import.meta.url)),
  async rewrites() {
    return [
      { source: '/api/:path*', destination: `${backend}/api/:path*` },
      { source: '/sanctum/csrf-cookie', destination: `${backend}/sanctum/csrf-cookie` },
    ];
  },
};

export default config;
