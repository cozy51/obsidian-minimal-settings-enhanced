import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Bundles TypeScript in memory and imports it. `alias` replaces packages. */
export async function importTs(contents, alias = {}) {
  const { outputFiles } = await esbuild.build({
    stdin: { contents, resolveDir: root, loader: 'ts' },
    bundle: true, write: false, format: 'esm', platform: 'node', alias,
    tsconfig: path.join(root, 'tsconfig.json'), sourcemap: false,
  });
  return import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`);
}

export async function loadCatalog() {
  const { upstreamStrings, enhancedStrings, properNouns, ja } = await importTs(
    `export * from './src/i18n/en'; export { ja } from './src/i18n/ja';`);
  return { en: [...upstreamStrings, ...enhancedStrings], ja, properNouns };
}
