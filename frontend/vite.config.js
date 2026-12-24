import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

const LOCALHOST_URL_PATTERN = /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(:\d+)?(\/|$)/i;

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const useMock = env.VITE_USE_MOCK === 'true';
  const apiBaseUrl = (env.VITE_API_BASE_URL || '').trim();

  if (command === 'build' && !useMock) {
    if (!apiBaseUrl) {
      console.warn(
        '[healthnavigator-frontend] WARNING: VITE_API_BASE_URL is not set for this production build. Live requests will fail with a configuration error until it is configured.'
      );
    } else if (LOCALHOST_URL_PATTERN.test(apiBaseUrl)) {
      console.warn(
        `[healthnavigator-frontend] WARNING: VITE_API_BASE_URL points to localhost (${apiBaseUrl}) in a production build. Live requests will be blocked from silently using localhost.`
      );
    }
  }

  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: 'http://localhost:8080',
          changeOrigin: true,
        },
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            'react-vendor': ['react', 'react-dom', 'react-router-dom'],
            'leaflet-vendor': ['leaflet', 'react-leaflet'],
            'ui-vendor': ['lucide-react', 'axios'],
          },
        },
      },
    },
  };
});
