# Minimal Theme Settings Enhanced

[日本語](README.md)

A fork of [Minimal Theme Settings](https://github.com/kepano/obsidian-minimal-settings) by kepano (Steph Ango) with a Japanese and English UI. Features, stored values, defaults and CSS classes are the same as the original.

## What is different

- Settings, commands, notices and dialogs in Japanese or English.
- Import of your settings from the original plugin.
- A warning when the original plugin is enabled at the same time.
- **More options** opens [Style Manager Enhanced](https://github.com/cozy51/obsidian-style-manager-enhanced) instead of Style Settings.

| Enhanced | Based on original | Requires Obsidian |
|---|---|---|
| 1.0.0 | 9.0.0 (commit `d87e1e6`) | 1.16.2 or later |

## Install

Install Minimal Theme first. Then download `main.js`, `manifest.json` and `styles.css` from [Releases](https://github.com/cozy51/obsidian-minimal-settings-enhanced/releases) into `<vault>/.obsidian/plugins/minimal-theme-settings-enhanced/`, restart Obsidian, and enable the plugin under **Settings → Community plugins**.

## Display language

Choose **Follow Obsidian** (default), **日本語** or **English** at the top of the settings. No restart is needed.

## Move from the original plugin

1. Keep the original installed, then install and enable Enhanced.
2. Select **Import** when asked. You can also do this later with **Import settings**.
3. Select **Disable the original** in the conflict warning.

Nothing changes until you confirm, and the original `data.json` is only read. Values that Obsidian itself manages (font size, heading folding, line numbers, readable line length) are not copied. To go back, disable Enhanced before you enable the original.

**Hotkeys** are not moved, because Obsidian stores them by plugin ID. Assign them again under **Settings → Hotkeys**, or quit Obsidian, back up `.obsidian/hotkeys.json`, and replace every `obsidian-minimal-settings:` with `minimal-theme-settings-enhanced:`. The command IDs are unchanged.

## Known issue

As in the original 9.0.0, the increase/decrease body font size commands set an invalid size if you have never changed the font size in Obsidian. Change it once under **Settings → Appearance** to avoid this.

## Development

See [docs/UPSTREAM.md](docs/UPSTREAM.md) (Japanese) for merging upstream updates and releasing. Report problems with this fork [here](https://github.com/cozy51/obsidian-minimal-settings-enhanced/issues), not to the original project.

## License

[MIT](LICENSE). Original work Copyright (c) 2020 Steph Ango.
