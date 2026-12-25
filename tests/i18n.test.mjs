import assert from 'node:assert/strict';
import test from 'node:test';
import { checkSources, readSources } from '../scripts/check-i18n.mjs';
import { loadCatalog } from '../scripts/load-catalog.mjs';
import { flatten, resolveLocale, setLanguage, start, log, t, visibleTexts } from './helpers.mjs';

const catalog = await loadCatalog();
const JAPANESE = /[\u3040-\u30ff\u4e00-\u9fff]/;

test('every UI string in src/ is translated', () => {
  assert.deepEqual(checkSources(readSources(), catalog), { errors: [], stale: [] });
});

test('the checker reports new upstream strings', () => {
  const source = `
    const a = { name: 'Brand new setting', control: { options: { x: 'New option' } } };
    plugin.addCommand({ id: 'x', name: 'New command' });
    button.setButtonText('Bare'); new Notice(\`Bare \${1}\`);`;
  assert.equal(checkSources([['new.ts', source]], catalog).errors.length, 5);
});

test('placeholders survive translation', () => {
  const names = text => (text.match(/\{\w+\}/g) ?? []).sort();
  for (const key of catalog.en) assert.deepEqual(names(catalog.ja[key]), names(key), key);
});

test('locale follows Obsidian unless set', () => {
  assert.equal(resolveLocale('auto', 'ja'), 'ja');
  assert.equal(resolveLocale('auto', 'en'), 'en');
  assert.equal(resolveLocale('auto', 'fr'), 'en');
  assert.equal(resolveLocale('en', 'ja'), 'en');
  assert.equal(resolveLocale('ja', 'en'), 'ja');
  assert.equal(resolveLocale('bogus', 'ja'), 'ja');
});

test('unknown text falls back to English', () => {
  log.language = 'ja';
  setLanguage('auto');
  assert.equal(t('Not translated yet'), 'Not translated yet');
});

test('Japanese UI has no untranslated text', async () => {
  const { plugin } = await start({ language: 'ja' });
  const texts = [...visibleTexts(plugin.tab), ...[...plugin.commands.values()].map(command => command.name)];
  assert.ok(texts.length > 150);
  assert.deepEqual(texts.filter(text => !JAPANESE.test(text) && !catalog.properNouns.includes(text)), []);
});

test('English UI shows only the original text', async () => {
  const { plugin } = await start({ language: 'en' });
  const texts = [...visibleTexts(plugin.tab), ...[...plugin.commands.values()].map(command => command.name)];
  assert.deepEqual(texts.filter(text => JAPANESE.test(text) && text !== '日本語'), []);
});

test('language is the first setting and switches without a restart', async () => {
  const { plugin, files } = await start({ language: 'en' });
  assert.equal(plugin.tab.settingItems[0].control.key, 'language');
  const ids = [...plugin.commands.keys()];
  await plugin.tab.setControlValue('language', 'ja');
  assert.equal(plugin.tab.settingItems[0].name, '表示言語');
  assert.equal(plugin.commands.get('toggle-minimal-focus-mode').name, 'フォーカスモードを切り替え');
  assert.deepEqual([...plugin.commands.keys()], ids);
  // Kept after a restart.
  const again = await start({ files, language: 'en' });
  assert.equal(again.plugin.tab.settingItems[0].name, '表示言語');
});

test('translation changes labels only, never stored values', async () => {
  const controls = async language => flatten((await start({ language })).plugin.tab.getSettingDefinitions())
    .filter(item => item.control)
    .map(({ control }) => ({ ...control, options: Object.keys(control.options ?? {}) }));
  assert.deepEqual(await controls('ja'), await controls('en'));
});
