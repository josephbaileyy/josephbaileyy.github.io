import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vite';

import { renderHome } from './content/home.js';
import { projectPages, renderProjectPage } from './content/project-pages.js';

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
        conceptSpace: fileURLToPath(new URL('./learning/space/index.html', import.meta.url)),
        ...Object.fromEntries(
          projectPages.map(({ path }) => [
            path.replaceAll('/', '-'),
            fileURLToPath(new URL(`./${path}/index.html`, import.meta.url)),
          ]),
        ),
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
      // Each project page's file holds only its name; content/project-pages.js writes the rest,
      // head included, before Vite looks for the styles and script to bundle.
      name: 'project-pages',
      transformIndexHtml: {
        order: 'pre',
        handler(html) {
          const [, path] = html.match(/<!-- PROJECT_PAGE (\S+) -->/) ?? [];
          return path ? renderProjectPage(path) : html;
        },
      },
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
