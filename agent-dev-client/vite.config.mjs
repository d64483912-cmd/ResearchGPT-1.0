import dotenv from 'dotenv';
dotenv.config();

import tailwindcss from 'tailwindcss';
import svgr from 'vite-plugin-svgr';
import path from 'path';

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    svgr(),
    tailwindcss({
      config: path.resolve(__dirname, './tailwind.config.cjs'),
    }),
  ],
  optimizeDeps: {
    noExternal: true,
  },
  build: {
    target: 'esnext',
    minify: false,
    terserOptions: {
      compress: {
        drop_console: true,
      },
    },
    treeshake: true,
    sourcemap: false,
    outDir: './build',
  },
  define: {
    'process.env': { ...process.env },
  },
  resolve: {
    alias: {
      '@/lib': path.resolve(__dirname, './src/app/lib'),
      '@/agent': path.resolve(__dirname, './src/app/agent'),
    },
  },
  assetsInclude: ['**/*.md'],
});
