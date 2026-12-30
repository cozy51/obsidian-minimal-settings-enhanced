import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({ selector: selector.trim(), body }));
const eink = rules.filter(({ body }) => /--eink-|--bg1|--tx1/.test(body));

test('E-ink fixes only apply to the E-ink color schemes', () => {
  assert.ok(eink.length > 0);
  for (const { selector } of eink) assert.match(selector, /^body\.minimal-palette.*minimal-eink-/, selector);
});

test('E-ink fixes always set the background and the text color together', () => {
  for (const { selector, body } of eink.filter(({ body }) => /background-color: var\(--(bg|eink-(fill|soft-fill|paper))/.test(body))) {
    assert.match(body, /[^-]\bcolor:/, selector);
  }
});

test('E-ink table selection is translucent, because it covers the cell text', () => {
  const values = eink.flatMap(({ body }) => [...body.matchAll(/--table-selection:\s*([^;]+);/g)].map(([, value]) => value));
  assert.ok(values.length > 0);
  for (const value of values) assert.match(value, /, transparent\)$/);
});

test('E-ink text selection color is translucent, because plugins fill items with it', () => {
  const values = eink.flatMap(({ selector, body }) => [...body.matchAll(/--text-selection:\s*([^;]+);/g)].map(([, value]) => ({ selector, value })));
  assert.ok(values.length > 0);
  // The editor paints this layer behind the text, which is inverted there.
  for (const { value } of values.filter(({ selector }) => !selector.endsWith('.cm-selectionLayer'))) assert.match(value, /, transparent\)$/);
});

test('E-ink hover keeps the text of selected buttons readable', () => {
  const hover = eink.filter(({ selector }) => / button:hover/.test(selector));
  const selected = hover.find(({ selector }) => selector.includes(':is(.is-active,'));
  assert.match(selected.body, /background-color: var\(--eink-soft-fill\)/);
  // These keep their own solid fill, so their text must not turn into the ink color.
  for (const { selector } of hover) assert.ok(selector.includes('.mle-sim-preset.is-active'), selector);
});

test('E-ink replaces every accent color of Excalidraw, which sets them as inline styles', () => {
  const { selector, body } = rules.find(({ body }) => body.includes('--color-surface-primary-container:'));
  assert.match(selector, /^body\.minimal-palette.*minimal-eink-/);
  const declarations = body.split(';').map((line) => line.trim()).filter(Boolean);
  for (const declaration of declarations) assert.match(declaration, / !important$/);
  const names = declarations.map((declaration) => declaration.split(':')[0]);
  for (const name of ['surface-primary-container', 'on-primary-container', 'primary', 'primary-darker', 'primary-darkest', 'primary-light', 'brand-hover']) {
    assert.ok(names.includes(`--color-${name}`), name);
  }
});

test('E-ink keys inside buttons follow the text color of the button', () => {
  const { body } = eink.concat(rules).find(({ selector }) => selector.endsWith(' button kbd'));
  assert.match(body, /[^-]\bcolor: inherit;/);
  assert.match(body, /background-color: color-mix\(in srgb, currentColor \d+%, transparent\)/);
});

test('The version is the same in every file', () => {
  const read = (name) => JSON.parse(readFileSync(new URL(`../${name}`, import.meta.url), 'utf8'));
  const { version, minAppVersion } = read('manifest.json');
  assert.equal(read('package.json').version, version);
  assert.equal(read('package-lock.json').version, version);
  assert.equal(read('versions.json')[version], minAppVersion);
});
