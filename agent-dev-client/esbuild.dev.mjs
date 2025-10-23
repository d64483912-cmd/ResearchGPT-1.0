import * as esbuild from 'esbuild';
import tailwindPlugin from 'esbuild-plugin-tailwindcss';
import svgr from 'esbuild-plugin-svgr';
import markdown from 'esbuild-plugin-markdown';
import fs from 'fs/promises';
import path from 'path';

const clientRootPath = process.cwd();

function resolveClientPath(relativePath) {
  return path.resolve(clientRootPath, relativePath);
}

// Copy static assets
try {
  await fs.cp(resolveClientPath('./static'), resolveClientPath('./build'), {
    recursive: true,
  });
  console.log('Copied static assets.');
} catch (error) {
  console.error('Failed to copy static assets:', error);
}

const config = {
  entryPoints: [resolveClientPath('./src/app/main.tsx')],
  outdir: resolveClientPath('./build'),
  absWorkingDir: clientRootPath,
  plugins: [
    markdown.markdownPlugin({}),
    tailwindPlugin({
      configPath: resolveClientPath('./tailwind.config.cjs'),
    }),
    svgr(),
  ],
  bundle: true,
  minify: false,
  sourcemap: true,
  target: 'es2020',
  logLevel: 'info',
};

const ctx = await esbuild.context(config);

await ctx.watch();

const PORT = 9000;
const HOST = 'localhost';

const { host = HOST, port = PORT } = await ctx.serve({
  servedir: resolveClientPath('./build'),
  port: PORT,
});

console.log(`esbuild dev server is running at http://${host}:${port}`);
