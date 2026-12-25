import { App } from 'obsidian';

export const ORIGINAL_PLUGIN_ID = 'obsidian-minimal-settings';

// Internal API not exposed in the public typings.
type AppWithPlugins = App & {
  plugins?: {
    plugins?: Record<string, unknown>;
    disablePluginAndSave?(id: string): Promise<void>;
  };
};

export function isOriginalEnabled(app: App): boolean {
  return Boolean((app as AppWithPlugins).plugins?.plugins?.[ORIGINAL_PLUGIN_ID]);
}

export async function disableOriginal(app: App): Promise<boolean> {
  try {
    await (app as AppWithPlugins).plugins?.disablePluginAndSave?.(ORIGINAL_PLUGIN_ID);
  } catch (e) {
    console.error('Minimal Theme Settings Enhanced: could not disable the original plugin', e);
  }
  return !isOriginalEnabled(app);
}

export type OriginalData =
  | { status: 'missing' }
  | { status: 'invalid' }
  | { status: 'ok'; data: Record<string, unknown> };

/** Reads the original plugin's data.json. Never writes to it. */
export async function readOriginalData(app: App): Promise<OriginalData> {
  const path = `${app.vault.configDir}/plugins/${ORIGINAL_PLUGIN_ID}/data.json`;
  try {
    if (!await app.vault.adapter.exists(path)) return { status: 'missing' };
    const data: unknown = JSON.parse(await app.vault.adapter.read(path));
    if (typeof data !== 'object' || data === null || Array.isArray(data)) return { status: 'invalid' };
    return { status: 'ok', data: data as Record<string, unknown> };
  } catch {
    return { status: 'invalid' };
  }
}
