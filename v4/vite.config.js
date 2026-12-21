import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vite';

import { renderHome } from './content/home.js';

const root = fileURLToPath(new URL('.', import.meta.url));

function serveLearningAtlas(server) {
  server.middlewares.use((request, response, next) => {
    const route = request.url?.match(/^\/learning(\/?)(\?.*)?$/);
    if (!route) return next();
    const [, slash, query = ''] = route;
    if (!slash) {
      response.writeHead(301, { Location: `/learning/${query}` });
      response.end();
      return;
    }
    // Serve the standalone public HTML before Vite's homepage fallback.
    request.url = `/learning/index.html${query}`;
    next();
  });
}

export default defineConfig({
  root,
  base: './',
  publicDir: fileURLToPath(new URL('./public', import.meta.url)),
  build: {
    outDir: fileURLToPath(new URL('./dist', import.meta.url)),
    emptyOutDir: true,
    sourcemap: false,
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      input: {
        home: fileURLToPath(new URL('./index.html', import.meta.url)),
        about: fileURLToPath(new URL('./about.html', import.meta.url)),
        atlas: fileURLToPath(new URL('./learning/space/atlas.html', import.meta.url)),
        conceptSpace: fileURLToPath(new URL('./learning/space/index.html', import.meta.url)),
      },
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/three/')) return 'three';
          if (id.includes('/node_modules/@dimforge/rapier3d-compat/')) return 'rapier';
          if (id.includes('/node_modules/gsap/')) return 'gsap';
          return undefined;
        },
      },
    },
  },
  server: {
    port: 5177,
    strictPort: true,
  },
  preview: {
    port: 4177,
    strictPort: true,
  },
  plugins: [
    {
      name: 'portfolio-favicon',
      transformIndexHtml: {
        order: 'post',
        handler(html) {
          return html
            .replace(/<link\b[^>]*\brel=["']icon["'][^>]*>\s*/gi, '')
            .replace(/<link\b[^>]*\brel=["']apple-touch-icon["'][^>]*>\s*/gi, '')
            .replace(
              '</head>',
              '  <link rel="icon" href="/favicon.ico" sizes="32x32" />\n' +
                '    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />\n' +
                '    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />\n  </head>',
            );
        },
      },
    },
    {
      name: 'learning-atlas-route',
      configureServer: serveLearningAtlas,
      configurePreviewServer: serveLearningAtlas,
    },
    {
      name: 'static-portfolio-content',
      transformIndexHtml(html) {
        return html.includes('<!-- HOME_CONTENT -->')
          ? html.replace('<!-- HOME_CONTENT -->', () => renderHome())
          : html;
      },
    },
  ],
});
