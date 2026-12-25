import { App, Setting, SettingDefinitionItem } from 'obsidian';
import { t } from '../i18n';
import { localizeDefinitions } from '../i18n/localize';
import { MinimalSettingsTab } from '../settings';
import type MinimalThemeEnhanced from './main';
import { isOriginalEnabled } from './original-plugin';

export class EnhancedSettingsTab extends MinimalSettingsTab {
  constructor(app: App, private enhanced: MinimalThemeEnhanced) {
    super(app, enhanced);
  }

  getSettingDefinitions(): SettingDefinitionItem[] {
    return localizeDefinitions([
      {
        name: 'Display language',
        desc: 'Language used for this plugin\'s settings and commands.',
        control: {
          type: 'dropdown',
          key: 'language',
          options: {
            'auto': 'Follow Obsidian',
            'ja': '日本語',
            'en': 'English',
          },
        },
      },
      {
        name: 'Conflict with the original plugin',
        desc: 'Minimal Theme Settings and Minimal Theme Settings Enhanced are both enabled. Their settings will conflict, so disable one of them.',
        visible: () => isOriginalEnabled(this.app),
        render: (setting: Setting) => {
          setting.addButton(button => button
            .setButtonText(t('Disable the original'))
            .onClick(() => this.enhanced.resolveConflict()));
        },
      },
      {
        name: 'Import settings',
        desc: 'Copy your settings from the original Minimal Theme Settings. The original settings file is not changed.',
        render: (setting: Setting) => {
          setting.addButton(button => button
            .setButtonText(t('Import'))
            .onClick(() => this.enhanced.importFromOriginal()));
        },
      },
      ...super.getSettingDefinitions(),
    ]);
  }

  async setControlValue(key: string, value: unknown): Promise<void> {
    await super.setControlValue(key, value);
    if (key === 'language') this.enhanced.applyLanguage();
  }
}
