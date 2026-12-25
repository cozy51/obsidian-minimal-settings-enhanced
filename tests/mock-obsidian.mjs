// Minimal stand-in for the `obsidian` module, enough to run the plugin in Node.
export const log = { notices: [], modals: [], language: 'en' };
export const getLanguage = () => log.language;

export class Plugin {
  constructor(app, manifest) { this.app = app; this.manifest = manifest; this.commands = new Map(); }
  async loadData() { const raw = this.app.files[this.dataPath]; return raw === undefined ? null : JSON.parse(raw); }
  async saveData(data) { this.app.files[this.dataPath] = JSON.stringify(data); }
  get dataPath() { return `.obsidian/plugins/${this.manifest.id}/data.json`; }
  addCommand(command) { this.commands.set(command.id, command); return command; }
  removeCommand(id) { this.commands.delete(id); }
  addSettingTab(tab) { this.tab = tab; tab.update(); }
  registerEvent() {}
}

export class PluginSettingTab {
  constructor(app, plugin) { this.app = app; this.plugin = plugin; this.updates = 0; }
  update() { this.updates++; this.settingItems = this.getSettingDefinitions(); }
  refreshDomState() {}
  async setControlValue(key, value) { this.plugin.settings[key] = value; await this.plugin.saveData(this.plugin.settings); }
}

export class Notice {
  constructor(message) { this.message = message; this.hidden = false; log.notices.push(this); }
  hide() { this.hidden = true; }
}

class El {
  createEl(tag, options = {}) { log.modals.at(-1)?.texts.push(options.text ?? ''); return new El(); }
  empty() {}
}

export class Modal {
  constructor(app) { this.app = app; this.contentEl = new El(); this.texts = []; }
  setTitle(title) { this.title = title; }
  open() { log.modals.push(this); this.onOpen(); }
  close() { this.onClose(); }
}

// Records labels and handlers, so tests can read and "click" them.
export class Setting {
  constructor() { this.buttons = []; log.modals.at(-1)?.texts && (log.modals.at(-1).setting = this); }
  setDesc(desc) { this.desc = desc; return this; }
  addButton(callback) {
    const button = {
      setButtonText(text) { this.text = text; return this; },
      setCta() { return this; },
      setIcon() { return this; },
      setTooltip(text) { this.text = text; return this; },
      onClick(handler) { this.click = handler; return this; },
    };
    callback(button);
    this.buttons.push(button);
    return this;
  }
  addExtraButton(callback) { return this.addButton(callback); }
  addSlider(callback) {
    this.slider = {
      setLimits(...limits) { this.limits = limits; return this; },
      setValue(value) { this.value = value; return this; },
      setDisplayFormat() { return this; },
      onChange(handler) { this.change = handler; return this; },
    };
    callback(this.slider);
    return this;
  }
}
