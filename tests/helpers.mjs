import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { importTs } from '../scripts/load-catalog.mjs';

const mock = path.join(path.dirname(fileURLToPath(import.meta.url)), 'mock-obsidian.mjs');

export const ORIGINAL_DATA = '.obsidian/plugins/obsidian-minimal-settings/data.json';
export const ENHANCED_DATA = '.obsidian/plugins/minimal-theme-settings-enhanced/data.json';

const { log, Setting, MinimalThemeEnhanced, DEFAULT_SETTINGS, planImport, resolveLocale, setLanguage, t } = await importTs(`
  export { log, Setting } from 'obsidian';
  export { default as MinimalThemeEnhanced } from './src/enhanced/main';
  export { DEFAULT_SETTINGS } from './src/settings';
  export { planImport } from './src/enhanced/import';
  export { resolveLocale, setLanguage, t } from './src/i18n';
`, { obsidian: mock });
export { log, Setting, DEFAULT_SETTINGS, planImport, resolveLocale, setLanguage, t };

export const settle = () => new Promise(resolve => setTimeout(resolve, 5));

function fakeBody() {
  const classes = new Set();
  const props = {};
  return {
    classes, props,
    classList: {
      add: (...names) => names.forEach(name => classes.add(name)),
      remove: (...names) => names.forEach(name => classes.delete(name)),
      contains: name => classes.has(name),
      toggle: (name, on) => { if (on) classes.add(name); else classes.delete(name); },
    },
    addClass: (...names) => names.forEach(name => classes.add(name)),
    removeClass: (...names) => names.forEach(name => classes.delete(name)),
    setCssProps: values => Object.assign(props, values),
    style: { removeProperty: name => delete props[name] },
  };
}

/** Starts the plugin in a fake vault. `files` persists between starts. */
export async function start({ files = {}, language = 'en', originalEnabled = false, minimalActive = true, config = {} } = {}) {
  Object.assign(log, { language, notices: [], modals: [] });
  const body = fakeBody();
  const observers = [];
  globalThis.document = { body, getElementsByClassName: () => [] };
  const theme = { minimalActive };
  const listeners = {};
  globalThis.getComputedStyle = () => ({ getPropertyValue: name => theme.minimalActive && name === '--bg1' ? ' #fff' : '' });
  globalThis.MutationObserver = class {
    constructor(callback) { this.callback = callback; }
    observe() { observers.push(this); }
    disconnect() { observers.splice(observers.indexOf(this), 1); }
  };
  globalThis.createFragment = callback => {
    const fragment = { texts: [], click: null };
    const create = (_, options) => {
      fragment.texts.push(options.text);
      return { addEventListener: (_event, handler) => { fragment.click = handler; } };
    };
    callback({ createEl: create, createDiv: options => create('div', options) });
    return fragment;
  };
  const vaultConfig = { baseFontSize: 16, theme: 'moonstone', ...config };
  const app = {
    files,
    writes: [],
    plugins: {
      manifests: {},
      plugins: originalEnabled ? { 'obsidian-minimal-settings': {} } : {},
      async disablePluginAndSave(id) { delete this.plugins[id]; body.classes.clear(); observers.forEach(o => o.callback()); },
    },
    vault: {
      configDir: '.obsidian',
      adapter: { exists: async p => p in files, read: async p => files[p] },
      getConfig: key => vaultConfig[key],
      setConfig: (key, value) => { vaultConfig[key] = value; },
      on() {},
    },
    workspace: {
      on(name, callback) { (listeners[name] ??= []).push(callback); },
      trigger(name) { listeners[name]?.forEach(callback => callback()); },
      onLayoutReady: callback => callback(),
    },
    setTheme() {}, updateFontSize() {},
  };
  const plugin = new MinimalThemeEnhanced(app, { id: 'minimal-theme-settings-enhanced' });
  await plugin.onload();
  await settle();
  return { app, plugin, body, files, observers, vaultConfig, theme };
}

export function flatten(items) {
  return items.flatMap(item => item.items ? [item, ...flatten(item.items)] : [item]);
}

/** Every string the settings tab shows, including imperatively rendered rows. */
export function visibleTexts(tab) {
  return flatten(tab.getSettingDefinitions()).flatMap(item => {
    const texts = [item.name, item.desc, item.heading, ...Object.values(item.control?.options ?? {})];
    if (item.render) {
      const setting = new Setting();
      item.render(setting);
      texts.push(setting.desc, ...setting.buttons.map(button => button.text));
    }
    return texts.filter(Boolean);
  });
}
