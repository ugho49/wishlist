import type { UserConfig } from 'vite';

import tailwindcss from '@tailwindcss/vite';
import { devtools } from '@tanstack/devtools-vite';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import react from '@vitejs/plugin-react';
import browserslistToEsbuild from 'browserslist-to-esbuild';
import { defineConfig } from 'vite';
import svgr from 'vite-plugin-svgr';

import { initialLoadBudget } from './initial-load-budget.ts';
import { prerenderPages } from './prerender-pages.ts';

const isNxGraphCreation = Boolean(
  (globalThis as typeof globalThis & { NX_GRAPH_CREATION?: boolean }).NX_GRAPH_CREATION,
);

const config: UserConfig = {
  root: import.meta.dirname,
  cacheDir: '../../node_modules/.vite/apps/front',

  server: {
    port: 4200,
    host: 'localhost',
    fs: {
      // Allow serving files from one level up to the project root
      allow: ['..'],
    },
  },

  preview: {
    port: 4300,
    host: 'localhost',
  },

  build: {
    target: browserslistToEsbuild(),
    outDir: '../../dist/apps/front',
    reportCompressedSize: true,
    emptyOutDir: true,
    commonjsOptions: {
      transformMixedEsModules: true,
    },
    rolldownOptions: {
      output: {
        // Evaluates the modules in import order, like the dev server, even across
        // the TanStack Router split chunks (side effects of the entry run first).
        // https://rolldown.rs/reference/OutputOptions.strictExecutionOrder
        strictExecutionOrder: true,
      },
    },
  },

  resolve: {
    tsconfigPaths: true,
  },

  plugins: [
    devtools(),
    tanstackRouter({
      target: 'react',
      autoCodeSplitting: true,
      // Nx loads this Vite config while hashing the workspace. Skip writing
      // routeTree.gen.ts then, otherwise Nx warns and pollutes --json stdout.
      enableRouteGeneration: !isNxGraphCreation,
    }),
    react(),
    tailwindcss(),
    svgr(),
    initialLoadBudget({ maxGzipKb: 235 }),
    prerenderPages(),
  ],
};

export default defineConfig(config);
