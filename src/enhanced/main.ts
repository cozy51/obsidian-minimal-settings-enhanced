import { Command, Notice } from 'obsidian';
import { registerAllCommands } from '../commands';
import { setLanguage, t } from '../i18n';
import MinimalTheme from '../main';
import { DEFAULT_SETTINGS } from '../settings';
import { loadRules } from '../utils/styles';
import { updateSidebar } from '../utils/theme';
import { collectDropdownValues, planImport } from './import';
import { confirmImport } from './import-modal';
import { removePaletteClass, updatePaletteClass } from './palette';
import { disableOriginal, isOriginalEnabled, readOriginalData } from './original-plugin';
import { ENHANCED_DEFAULTS, EnhancedSettings } from './settings';
import { EnhancedSettingsTab } from './settings-tab';

/**
 * Entry point. Adds translation, settings import and conflict detection around
 * the original plugin class, which stays as close to upstream as possible.
 */
export default class MinimalThemeEnhanced extends MinimalTheme {
  declare settings: EnhancedSettings;

  private settingTab?: EnhancedSettingsTab;
  private commandIds = new Set<string>();
  private bodyObserver?: MutationObserver;
  private conflictNotice?: Notice;
  private conflicting = false;
  private unloaded = false;

  async onload() {
    await super.onload();
    updatePaletteClass();
    this.registerEvent(this.app.workspace.on('css-change', updatePaletteClass));
    this.app.workspace.onLayoutReady(() => void this.onReady());
  }

  onunload() {
    // Stop watching first: super.onunload() removes the classes we restore.
    this.unloaded = true;
    this.bodyObserver?.disconnect();
    this.bodyObserver = undefined;
    this.conflictNotice?.hide();
    super.onunload();
    removePaletteClass();
  }

  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, ENHANCED_DEFAULTS, await this.loadData());
    setLanguage(this.settings.language);
  }

  protected createSettingTab() {
    this.settingTab = new EnhancedSettingsTab(this.app, this);
    return this.settingTab;
  }

  addCommand(command: Command): Command {
    this.commandIds.add(command.id);
    return super.addCommand({ ...command, name: t(command.name) });
  }

  /** Applies the display language without a restart. */
  applyLanguage() {
    setLanguage(this.settings.language);
    const ids = [...this.commandIds];
    this.commandIds.clear();
    ids.forEach(id => this.removeCommand(id));
    registerAllCommands(this);
    this.settingTab?.update();
  }

  private async onReady() {
    updatePaletteClass();
    await this.offerFirstImport();
    // The plugin may have been disabled while the import dialog was open.
    if (!this.unloaded) this.watchOriginal();
  }

  private async offerFirstImport() {
    if (this.settings.importPromptHandled) return;
    const source = await readOriginalData(this.app);
    if (source.status === 'ok') await this.importFromOriginal(true);
    if (this.unloaded) return;
    this.settings.importPromptHandled = true;
    await this.saveSettings();
  }

  async importFromOriginal(quiet = false) {
    const source = await readOriginalData(this.app);
    if (source.status !== 'ok') {
      new Notice(source.status === 'missing'
        ? t('No settings from the original Minimal Theme Settings were found in this vault.')
        : t('The original settings file could not be read. Nothing was changed.'));
      return;
    }

    const dropdowns = collectDropdownValues(this.settingTab?.getSettingDefinitions() ?? []);
    const plan = planImport(source.data, this.settings, dropdowns);
    if (Object.keys(plan.changes).length === 0) {
      if (!quiet) new Notice(t('There is nothing to import from the original plugin.'));
      return;
    }
    if (!await confirmImport(this.app, plan) || this.unloaded) return;

    try {
      // Save first, so that a failed write leaves the running settings alone.
      await this.saveData({ ...this.settings, ...plan.changes });
    } catch (e) {
      console.error('Minimal Theme Settings Enhanced: import failed', e);
      new Notice(t('Settings could not be saved. Nothing was imported.'));
      return;
    }
    Object.assign(this.settings, plan.changes);
    this.reapply();
    this.settingTab?.update();
    new Notice(t('Settings imported from Minimal Theme Settings.'));
  }

  private reapply() {
    loadRules();
    this.updateLightScheme();
    this.updateDarkScheme();
    this.refresh();
    updateSidebar(this.settings);
  }

  /**
   * Both plugins write the same body classes. When the original is disabled it
   * removes them all, including ours, so put them back. The same observer tells
   * us when the original is enabled later on.
   */
  private watchOriginal() {
    this.checkConflict();
    this.bodyObserver = new MutationObserver(() => {
      if (!document.body.classList.contains('minimal-theme')) this.reapply();
      this.checkConflict();
    });
    this.bodyObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }

  private checkConflict() {
    const conflicting = isOriginalEnabled(this.app);
    if (conflicting === this.conflicting) return;
    this.conflicting = conflicting;
    this.conflictNotice?.hide();
    this.conflictNotice = conflicting ? this.showConflictNotice() : undefined;
    this.settingTab?.refreshDomState();
  }

  private showConflictNotice(): Notice {
    const content = createFragment(fragment => {
      fragment.createDiv({
        text: t('Minimal Theme Settings and Minimal Theme Settings Enhanced are both enabled. Their settings will conflict, so disable one of them.'),
      });
      fragment.createEl('button', { text: t('Disable the original') })
        .addEventListener('click', () => void this.resolveConflict());
    });
    return new Notice(content, 0);
  }

  async resolveConflict() {
    const disabled = await disableOriginal(this.app);
    new Notice(disabled
      ? t('Minimal Theme Settings was disabled.')
      : t('The original plugin could not be disabled. Disable it under Community plugins.'));
    this.checkConflict();
  }
}
