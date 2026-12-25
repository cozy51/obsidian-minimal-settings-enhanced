import { App, Modal, Setting } from 'obsidian';
import { t } from '../i18n';
import type { ImportPlan } from './import';

/** Asks before importing. Resolves to true only if the user selects Import. */
export function confirmImport(app: App, plan: ImportPlan): Promise<boolean> {
  return new Promise(resolve => new ImportModal(app, plan, resolve).open());
}

class ImportModal extends Modal {
  private confirmed = false;

  constructor(app: App, private plan: ImportPlan, private done: (confirmed: boolean) => void) {
    super(app);
  }

  onOpen() {
    const { contentEl, plan } = this;
    this.setTitle(t('Import settings from Minimal Theme Settings?'));
    contentEl.createEl('p', {
      text: t('Settings from the original plugin were found. {count} settings will be replaced with the original values.', {
        count: Object.keys(plan.changes).length,
      }),
    });
    const notes = contentEl.createEl('ul');
    notes.createEl('li', { text: t('The original settings file is only read. It is never changed or deleted.') });
    if (plan.invalid.length > 0) {
      notes.createEl('li', {
        text: t('{count} values could not be read and will keep their current value.', { count: plan.invalid.length }),
      });
    }
    notes.createEl('li', { text: t('Hotkeys are not imported. See the README for how to move them.') });
    notes.createEl('li', { text: t('You can import later from the settings of this plugin.') });

    new Setting(contentEl)
      .addButton(button => button
        .setButtonText(t('Import'))
        .setCta()
        .onClick(() => {
          this.confirmed = true;
          this.close();
        }))
      .addButton(button => button
        .setButtonText(t('Don\'t import'))
        .onClick(() => this.close()));
  }

  onClose() {
    this.contentEl.empty();
    this.done(this.confirmed);
  }
}
