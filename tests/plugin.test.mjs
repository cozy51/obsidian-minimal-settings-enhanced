import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_SETTINGS, ENHANCED_DATA, flatten, log, ORIGINAL_DATA, planImport, settle, Setting, start } from './helpers.mjs';

const ORIGINAL = {
  ...DEFAULT_SETTINGS,
  lightScheme: 'minimal-nord-light', darkStyle: 'minimal-dark-black', lineWidth: 45, focusMode: true,
  textNormal: 22, editorFont: 'Foo', maxWidth: null, tableWidth: 'bad value',
};
const saved = files => JSON.parse(files[ENHANCED_DATA]);
const clickModal = async index => { log.modals.at(-1).setting.buttons[index].click(); await settle(); };

test('first start offers the import and applies it once confirmed', async () => {
  const raw = JSON.stringify(ORIGINAL);
  const files = { [ORIGINAL_DATA]: raw };
  const { plugin, body } = await start({ files, language: 'ja' });
  assert.equal(log.modals.length, 1);
  assert.ok(log.modals[0].texts.some(text => text.includes('4件の設定')));
  assert.equal(plugin.settings.lightScheme, 'minimal-default-light', 'nothing changes before confirmation');

  await clickModal(0);
  assert.equal(plugin.settings.lightScheme, 'minimal-nord-light');
  assert.equal(plugin.settings.maxWidth, 88, 'invalid values keep the current value');
  assert.equal(plugin.settings.tableWidth, 'table-default-width');
  assert.equal(plugin.settings.textNormal, 16, 'managed by Obsidian');
  assert.ok(!('editorFont' in plugin.settings), 'unknown keys are ignored');
  assert.ok(body.classes.has('minimal-nord-light') && !body.classes.has('minimal-default-light'));
  assert.equal(body.props['--line-width'], '45rem');
  assert.equal(files[ORIGINAL_DATA], raw, 'the original file is untouched');

  // The prompt does not come back, and importing again is a no-op.
  const before = files[ENHANCED_DATA];
  const again = await start({ files, language: 'ja' });
  assert.equal(log.modals.length, 0);
  await again.plugin.importFromOriginal();
  assert.equal(files[ENHANCED_DATA], before);
});

test('declining keeps the settings and does not ask again', async () => {
  const files = { [ORIGINAL_DATA]: JSON.stringify(ORIGINAL) };
  await start({ files });
  await clickModal(1);
  assert.equal(saved(files).lightScheme, 'minimal-default-light');
  await start({ files });
  assert.equal(log.modals.length, 0);
});

test('missing or broken original data changes nothing', async () => {
  for (const [files, message] of [
    [{}, /No settings/],
    [{ [ORIGINAL_DATA]: '{broken' }, /could not be read/],
    [{ [ORIGINAL_DATA]: '[]' }, /could not be read/],
  ]) {
    const { plugin } = await start({ files });
    assert.equal(log.modals.length, 0);
    const before = files[ENHANCED_DATA];
    await plugin.importFromOriginal();
    assert.match(log.notices.at(-1).message, message);
    assert.equal(files[ENHANCED_DATA], before);
  }
});

test('a failed save leaves the running settings alone', async () => {
  const files = {};
  const { plugin } = await start({ files });
  files[ORIGINAL_DATA] = JSON.stringify(ORIGINAL);
  const pending = plugin.importFromOriginal();
  await settle();
  plugin.saveData = async () => { throw new Error('disk full'); };
  const { error } = console;
  console.error = () => {};
  log.modals.at(-1).setting.buttons[0].click();
  await pending;
  console.error = error;
  assert.equal(plugin.settings.lineWidth, 40);
  assert.match(log.notices.at(-1).message, /could not be saved/);
});

test('planImport is idempotent', () => {
  const dropdowns = { lightScheme: ['minimal-nord-light'] };
  const { changes } = planImport(ORIGINAL, DEFAULT_SETTINGS, dropdowns);
  assert.deepEqual(planImport(ORIGINAL, { ...DEFAULT_SETTINGS, ...changes }, dropdowns).changes, {});
});

test('warns while the original is enabled and restores styles once it is disabled', async () => {
  const { plugin, app, body } = await start({ originalEnabled: true });
  const warning = log.notices[0];
  assert.match(warning.message.texts[0], /both enabled/);
  const row = plugin.tab.settingItems[1];
  assert.equal(row.visible(), true);

  warning.message.click();
  await settle();
  assert.equal(warning.hidden, true);
  assert.equal(row.visible(), false);
  assert.deepEqual(app.plugins.plugins, {});
  assert.ok(body.classes.has('minimal-theme') && body.classes.has('minimal-default-light'));
});

test('warns when the original is enabled later; no warning otherwise', async () => {
  const { app, observers } = await start();
  assert.equal(log.notices.length, 0);
  app.plugins.plugins['obsidian-minimal-settings'] = {};
  observers.forEach(observer => observer.callback());
  observers.forEach(observer => observer.callback());
  assert.equal(log.notices.length, 1);
});

test('unloading removes every class and stops watching', async () => {
  const { plugin, body, observers } = await start();
  plugin.onunload();
  assert.equal(observers.length, 0);
  assert.deepEqual([...body.classes].filter(name => name !== 'minimal-readable-off'), []);
});

test('the E-ink fixes follow the active theme', async () => {
  const { app, body, theme } = await start({ minimalActive: false });
  assert.ok(!body.classes.has('minimal-palette'));
  theme.minimalActive = true;
  app.workspace.trigger('css-change');
  assert.ok(body.classes.has('minimal-palette'));
  theme.minimalActive = false;
  app.workspace.trigger('css-change');
  assert.ok(!body.classes.has('minimal-palette'));
});

test('every control is saved and applied', async () => {
  const { plugin, files, body } = await start({ config: { theme: 'system' } });
  for (const { control } of flatten(plugin.tab.getSettingDefinitions()).filter(item => item.control)) {
    if (control.key === 'language') continue;
    const values = control.type === 'toggle' ? [true, false] : Object.keys(control.options);
    for (const value of values) {
      await plugin.tab.setControlValue(control.key, value);
      assert.equal(saved(files)[control.key], value);
      if (control.type === 'dropdown') assert.ok(body.classes.has(value), value);
    }
  }
});

test('sliders save, apply and reset', async () => {
  const { plugin, files, body } = await start();
  const css = { textSmall: '--font-ui-small', lineHeight: '--line-height', lineWidth: '--line-width', lineWidthWide: '--line-width-wide', maxWidth: '--max-width' };
  const rows = flatten(plugin.tab.getSettingDefinitions()).filter(item => item.render).map(item => {
    const setting = new Setting();
    item.render(setting);
    return setting;
  }).filter(setting => setting.slider);
  assert.equal(rows.length, 5);
  for (const [index, key] of Object.keys(css).entries()) {
    const { slider, buttons } = rows[index];
    await slider.change(slider.limits[1]);
    assert.equal(saved(files)[key], slider.limits[1]);
    assert.ok(body.props[css[key]].startsWith(String(slider.limits[1])));
    await buttons[0].click();
    assert.equal(saved(files)[key], DEFAULT_SETTINGS[key]);
  }
});

test('every command runs', async () => {
  const { plugin } = await start();
  for (const command of [...plugin.commands.values()]) command.callback();
  assert.equal(plugin.settings.lightScheme, 'minimal-things-light');
  assert.equal(plugin.settings.darkScheme, 'minimal-things-dark');
});

test('More options opens, enables or links to Style Manager Enhanced', async () => {
  const { plugin, app } = await start();
  const id = 'style-manager-enhanced';
  const calls = [];
  app.plugins.manifests = {};
  app.plugins.enablePlugin = async pluginId => { calls.push(`enable ${pluginId}`); app.plugins.plugins[pluginId] = {}; };
  app.setting = { open: () => calls.push('open'), openTabById: tabId => calls.push(`tab ${tabId}`) };
  const previousWindow = globalThis.window;
  globalThis.window = { ...previousWindow, open: url => calls.push(url) };
  const click = async () => {
    const setting = new Setting();
    flatten(plugin.tab.getSettingDefinitions()).find(item => item.name === 'More options').render(setting);
    await setting.buttons[0].click();
  };
  try {
    await click();
    app.plugins.manifests[id] = {};
    await click();
    await click();
  } finally {
    globalThis.window = previousWindow;
  }
  assert.deepEqual(calls, ['https://github.com/cozy51/obsidian-style-manager-enhanced', `enable ${id}`, 'open', `tab ${id}`]);
});
