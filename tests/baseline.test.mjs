// Guards the parts that must stay identical to the original plugin. After an
// upstream merge, review the difference and run: npm run test:update-baseline
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { DEFAULT_SETTINGS, flatten, Setting, start } from './helpers.mjs';

const file = new URL('./upstream-baseline.json', import.meta.url);
const ENHANCED_KEYS = ['language'];

test('keys, defaults, option values, slider limits and command IDs match upstream', async () => {
  const { plugin } = await start();
  const items = flatten(plugin.tab.getSettingDefinitions());
  const sliders = items.filter(item => item.render).map(item => {
    const setting = new Setting();
    item.render(setting);
    return setting.slider && [item.name, setting.slider.limits];
  }).filter(Boolean);
  const actual = {
    defaults: DEFAULT_SETTINGS,
    controls: Object.fromEntries(items.filter(item => item.control && !ENHANCED_KEYS.includes(item.control.key))
      .map(({ control }) => [control.key, control.options ? Object.keys(control.options) : control.type])),
    sliders: Object.fromEntries(sliders),
    commands: [...plugin.commands.keys()],
  };
  if (process.env.UPDATE_BASELINE) fs.writeFileSync(file, `${JSON.stringify(actual, null, 2)}\n`);
  assert.deepEqual(actual, JSON.parse(fs.readFileSync(file, 'utf8')));
});
