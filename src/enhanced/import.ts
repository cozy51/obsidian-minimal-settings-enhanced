import type { SettingDefinitionItem } from 'obsidian';
import { DEFAULT_SETTINGS, MinimalSettings } from '../settings';

// These mirror Obsidian's own editor settings and are re-read from the vault
// config on every start, so a copied value would only be stale.
export const VAULT_MANAGED_KEYS: readonly string[] = ['textNormal', 'folding', 'lineNumbers', 'readableLineLength'];

export interface ImportPlan {
  /** Values that differ from the current settings. */
  changes: Partial<MinimalSettings>;
  /** Keys whose stored value is unusable; the current value is kept. */
  invalid: string[];
}

/** Collects the allowed values of every dropdown, keyed by setting. */
export function collectDropdownValues(items: SettingDefinitionItem[]): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  for (const item of items) {
    if ('items' in item && item.items) Object.assign(result, collectDropdownValues(item.items));
    if ('control' in item && item.control?.type === 'dropdown') {
      result[item.control.key] = Object.keys(item.control.options);
    }
  }
  return result;
}

/**
 * Compares the original plugin's data with the current settings. Pure: running
 * it again after an import yields no changes. Unknown keys are ignored.
 */
export function planImport(
  source: Record<string, unknown>,
  current: MinimalSettings,
  dropdownValues: Record<string, string[]>,
): ImportPlan {
  const changes: Record<string, unknown> = {};
  const invalid: string[] = [];
  const currentValues = current as unknown as Record<string, unknown>;

  for (const [key, defaultValue] of Object.entries(DEFAULT_SETTINGS)) {
    if (VAULT_MANAGED_KEYS.includes(key) || !Object.prototype.hasOwnProperty.call(source, key)) continue;
    const value = source[key];
    const valid = typeof value === typeof defaultValue
      && (typeof value !== 'number' || (Number.isFinite(value) && value > 0))
      && (!(key in dropdownValues) || dropdownValues[key].includes(value as string));
    if (!valid) invalid.push(key);
    else if (value !== currentValues[key]) changes[key] = value;
  }
  return { changes, invalid };
}
