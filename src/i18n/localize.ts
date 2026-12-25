import type { SettingDefinitionItem } from 'obsidian';
import { t } from './index';

const TEXT_FIELDS = ['name', 'desc', 'heading', 'placeholder', 'emptyState', 'displayValue'];
const NESTED_FIELDS = ['control', 'search', 'addItem'];

type Dict = Record<string, unknown>;

function localizeNode(node: Dict): Dict {
  const result: Dict = { ...node };
  for (const field of TEXT_FIELDS) {
    const value = result[field];
    if (typeof value === 'string') result[field] = t(value);
  }
  for (const field of NESTED_FIELDS) {
    if (result[field]) result[field] = localizeNode(result[field] as Dict);
  }
  // Only dropdown labels are translated. The keys are the stored values.
  if (result.options) {
    result.options = Object.fromEntries(
      Object.entries(result.options as Record<string, string>).map(([value, label]) => [value, t(label)]),
    );
  }
  if (Array.isArray(result.items)) {
    result.items = (result.items as Dict[]).map(localizeNode);
  }
  return result;
}

/** Returns translated copies of declarative setting definitions. */
export function localizeDefinitions(items: SettingDefinitionItem[]): SettingDefinitionItem[] {
  return items.map(item => localizeNode(item as unknown as Dict) as unknown as SettingDefinitionItem);
}
