# オリジナルの更新の取り込みとリリース

## 構成

オリジナルとの差分を小さくするため、追加機能は別のフォルダーに分けています。

| 場所 | 内容 |
|---|---|
| `src/i18n/` | 翻訳。英語の原文がそのまま翻訳キーになります |
| `src/enhanced/` | 表示言語、インポート、競合の警告。`main.ts` がビルドの入口です |
| `src/main.ts` | オリジナル。設定タブを差し替えるための `createSettingTab()` だけ追加 |
| `src/settings.ts` | オリジナル。直接表示する文字列を `t()` で囲み、「More options」の対象をStyle Manager Enhancedに変更 |
| `src/commands/`、`src/utils/` | オリジナルのまま |

設定項目名、説明、選択肢、コマンド名は表示直前に翻訳するので、オリジナルのコードに手を加える必要はありません。

## 取り込み手順

初回だけ、オリジナルを `upstream` として登録します。

```bash
git remote add upstream https://github.com/kepano/obsidian-minimal-settings.git
git remote set-url --push upstream DISABLED
```

1. 作業用ブランチで取り込みます。タグは自分のリリースと混ざるので取得しません。

   ```bash
   git fetch --no-tags upstream main
   git switch -c merge-upstream main
   git log --oneline main..upstream/main
   git merge upstream/main
   ```

2. 競合を解消します。`manifest.json`、`versions.json`、`package.json` のバージョン、README、`release.yml` はこのリポジトリ側を残します。依存関係の更新は取り込みます。履歴を共有しているので、PRはスカッシュせずマージコミットで取り込んでください。
3. 未翻訳の文字列を確認します。

   ```bash
   npm ci
   npm run check:i18n
   ```

   - `not in src/i18n/en.ts`：`en.ts` の `upstreamStrings` と `ja.ts` に追加します。固有名詞は `properNouns` に追加します。
   - `wrap in t()`：該当箇所を `t('...')` で囲みます。
   - `unused key`：不要になった翻訳を削除します。

4. 設定キー、初期値、選択肢、スライダー範囲、コマンドIDの変化を確認します。

   ```bash
   npm test
   ```

   `baseline.test.mjs` が失敗したら、差分がオリジナルの変更どおりかを確認してから基準を更新します。

   ```bash
   npm run test:update-baseline
   ```

5. `npm run lint` と `npm run build` を実行し、テスト用の保管庫で表示を確認します。
6. READMEの対応表と `CHANGELOG.md` を更新します。

## リリース手順

BRATは、公開済みのGitHubリリースのバージョンが手元より新しいときだけ更新します。`main` に取り込んだだけでは更新は届かないので、利用者に届けたい変更では必ずバージョンを上げます。

1. `manifest.json`、`package.json`、`package-lock.json`、`versions.json`、`CHANGELOG.md` のバージョンを更新します。`main.js` もリポジトリに含めているので、`npm run build` で作り直してコミットします。
2. `main` に取り込みます。そのバージョンのリリースがまだなければ、GitHub Actionsが同じ名前のタグを付け、`main.js`、`manifest.json`、`styles.css` を添付したリリースを公開します。下書きにはしません。

タグは `v` なしです。Obsidianのコミュニティプラグインは、タグと `manifest.json` のバージョンの完全一致が条件だからです。

失敗したときは、Actionsの「Release Obsidian plugin」を再実行します。
