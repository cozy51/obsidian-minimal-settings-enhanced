import type { LanguageSetting } from '../i18n';
import type { MinimalSettings } from '../settings';

/** Keys added by the Enhanced fork, stored next to the original ones. */
export interface EnhancedSettings extends MinimalSettings {
  language: LanguageSetting;
  /** The first-run import prompt was answered, or was not needed. */
  importPromptHandled: boolean;
}

export const ENHANCED_DEFAULTS: Omit<EnhancedSettings, keyof MinimalSettings> = {
  language: 'auto',
  importPromptHandled: false,
};
