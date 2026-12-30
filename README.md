# Minimal Theme Settings Enhanced

[English](README.en.md)

Obsidianの[Minimal Theme](https://github.com/kepano/obsidian-minimal)を設定するプラグイン「[Minimal Theme Settings](https://github.com/kepano/obsidian-minimal-settings)」（作者：kepano / Steph Ango）を日本語化したフォークです。機能、設定値、初期値、CSSクラスはオリジナルのままです。

![設定画面](docs/images/settings-conflict.png)

（画像は、オリジナル版が同時に有効なときの警告を含む例です）

## オリジナルとの違い

- 設定画面、コマンド名、通知、確認ダイアログを日本語で表示します。英語にも切り替えられます。
- オリジナル版の設定をインポートできます。
- オリジナル版が同時に有効なときは警告します。
- 「詳細オプション」から、Style Settingsの代わりにStyle Manager Enhancedを開きます。

| Enhanced | 元にしたオリジナル | 必要なObsidian |
|---|---|---|
| 1.0.0 | 9.0.0（コミット `d87e1e6`） | 1.16.2以降 |

## インストール

Minimal Themeを先にインストールしてください。

### 手動

1. [Releases](https://github.com/cozy51/obsidian-minimal-settings-enhanced/releases)から `main.js`、`manifest.json`、`styles.css` をダウンロードします。
2. 保管庫の `.obsidian/plugins/minimal-theme-settings-enhanced/` に3つのファイルを置きます。
3. Obsidianを再起動し、**設定 → コミュニティプラグイン**で「Minimal Theme Settings Enhanced」を有効にします。

### BRAT

[BRAT](https://github.com/TfTHacker/obsidian42-brat)に `cozy51/obsidian-minimal-settings-enhanced` を追加します。新しいバージョンが公開されると、BRATの更新確認で更新できます。

## 表示言語

設定画面の一番上にある**表示言語**で選びます。再起動は不要です。

- **Obsidianの言語設定に従う**（初期値）：Obsidianが日本語なら日本語、それ以外は英語
- **日本語**
- **English**

## オリジナル版からの移行

1. オリジナル版は削除せず、Enhanced版をインストールして有効にします。
2. オリジナル版の設定が見つかると、インポートするかどうかの確認が表示されます。**インポート**を選びます。
3. 競合の警告が表示されたら、**オリジナル版を無効にする**を選びます。
4. 表示を確認し、必要なら[ホットキーを移行](#ホットキー)します。その後、オリジナル版はアンインストールしてかまいません。

確認で「インポートしない」を選んだ場合も、設定画面の**設定のインポート**からいつでも実行できます。

- 確認するまで設定は変わりません。オリジナルの `data.json` は読み取るだけです。
- 何度実行しても結果は同じです。ただし、インポート後にEnhanced版で変えた値は、再度インポートするとオリジナル版の値に戻ります。
- 不正な値と、廃止された項目（`editorFont` など）は取り込みません。
- 本文の文字サイズ、見出しの折りたたみ、行番号、読みやすい行の長さは、Obsidian本体の設定がそのまま使われるため対象外です。
- オリジナル版に戻すときは、先にEnhanced版を無効にしてから、オリジナル版を有効にしてください。

### ホットキー

ホットキーは自動では移行されません。Obsidianはホットキーを「プラグインID:コマンドID」で保存しており、プラグインIDが変わるためです。コマンドIDはオリジナルと同じなので、次のどちらかで移行できます。

**設定画面から**：**設定 → ホットキー**で「Minimal Theme Settings Enhanced」を検索し、割り当て直します。

**ファイルを編集**（割り当てが多い場合）：

1. Obsidianを終了し、`.obsidian/hotkeys.json` をバックアップします。
2. ファイル内の `obsidian-minimal-settings:` を、すべて `minimal-theme-settings-enhanced:` に置き換えます。
3. Obsidianを起動し、ホットキーが動くことを確認します。

## 互換性

Linux版Obsidian 1.16.2とMinimal 9.1.4で、次の組み合わせを確認しました。確認したのは、読み込み、設定画面の表示、Minimalの設定の反映、コンソールエラーの有無です。各プラグインの全機能は確認していません。

| 対象 | バージョン | 結果 |
|---|---|---|
| Style Settings | 1.0.9 | 問題なし |
| Style Manager | 0.6.0 | 問題なし（Style Settingsとは別々に確認） |
| CSSスニペット | - | 問題なし |
| Bases | 本体機能 | 問題なし |
| PDF++ | 0.40.31 | 併用可。設定画面を開くとエラーが出ますが、PDF++単体でも起きます |
| Hover Editor Enhanced | 1.0.0 | 問題なし |
| Folder Limit Enhanced | 1.4.1 | 問題なし |
| Power Tables Enhanced | 1.0.0 | 問題なし |

「詳細オプション」のボタンは、オリジナルと違い、[Style Manager Enhanced](https://github.com/cozy51/obsidian-style-manager-enhanced)の設定画面を開きます。無効なときは有効化し、未インストールのときはGitHubのページを開きます。Style Settingsや、オリジナルのStyle Managerとは同時に有効にしないでください。

### 既知の問題

- Obsidianの文字サイズを一度も変更していない保管庫で「本文の文字サイズを大きくする／小さくする」コマンドを実行すると、文字サイズが不正な値になります。オリジナル9.0.0と同じ動作です。**設定 → 外観**で文字サイズを一度変更しておくと避けられます。

## 開発

```bash
npm ci
npm run lint && npm run check:i18n && npm test && npm run build
```

- 翻訳の追加：`src/i18n/en.ts` に英語、`src/i18n/ja.ts` に日本語を書きます。
- [オリジナルの更新を取り込む手順とリリース手順](docs/UPSTREAM.md)
- [変更履歴](CHANGELOG.md)

このフォークの不具合は、オリジナルではなく[こちらのIssues](https://github.com/cozy51/obsidian-minimal-settings-enhanced/issues)に報告してください。

## ライセンス

[MIT License](LICENSE)。オリジナルの著作権は Copyright (c) 2020 Steph Ango です。
