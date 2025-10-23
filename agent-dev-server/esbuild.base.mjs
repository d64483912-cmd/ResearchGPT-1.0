import pkg from './package.json' with { type: "json" };

const deps = Object.keys(pkg.dependencies || {}).filter(dep => !dep.startsWith('@openai'));

export const ctxConfig = {
  entryPoints: ['src/**/*.ts'],
  outdir: './build',
  platform: 'node',
  target: 'node22',
  format: 'cjs',
  bundle: true,
  minify: false,
  sourcemap: true,
  external: [
    'fs',
    'path',
    'http',
    'https',
    'url',
    'crypto',
    'stream',
    'util',
    'events',
    'buffer',
    'process',
    'os',
    'child_process',
    ...deps,
  ],
}
