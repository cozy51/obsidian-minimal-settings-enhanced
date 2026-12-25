// Finds user-visible strings in src/ that are missing from the translation
// catalog. Run after merging upstream: new settings and commands show up here.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { loadCatalog } from './load-catalog.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

// Declarative properties whose string values are shown to the user. They are
// translated by localizeDefinitions() and addCommand().
const TEXT_PROPERTIES = new Set(['name', 'desc', 'heading', 'placeholder', 'emptyState', 'displayValue']);
// Imperative calls that show text at once, so the literal must go through t().
const TEXT_CALLS = new Set(['setName', 'setDesc', 'setButtonText', 'setTooltip', 'setPlaceholder', 'setTitle', 'setHeading', 'setText', 'setContent', 'appendText']);
// Helpers that forward their first arguments to declarative properties.
const HELPER_ARGS = { sliderSetting: 2 };

const isText = node => ts.isStringLiteralLike(node) || ts.isTemplateExpression(node);

/** Returns the strings that need a catalog entry and the literals not passed to t(). */
export function scanSource(fileName, source) {
  const file = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true);
  const keys = [];
  const unwrapped = [];
  const at = node => `${fileName}:${file.getLineAndCharacterOfPosition(node.getStart()).line + 1}`;
  const addKey = node => {
    if (ts.isStringLiteralLike(node)) {
      if (node.text) keys.push({ text: node.text, at: at(node) });
    } else if (ts.isTemplateExpression(node)) {
      unwrapped.push({ text: node.getText(), at: at(node) });
    } else if (ts.isConditionalExpression(node)) {
      addKey(node.whenTrue);
      addKey(node.whenFalse);
    }
  };
  const addUnwrapped = node => {
    if (isText(node)) {
      if (node.text !== '') unwrapped.push({ text: node.getText(), at: at(node) });
    } else if (ts.isConditionalExpression(node)) {
      addUnwrapped(node.whenTrue);
      addUnwrapped(node.whenFalse);
    }
  };
  const visit = node => {
    if (ts.isPropertyAssignment(node)) {
      const name = node.name.text;
      if (TEXT_PROPERTIES.has(name)) addKey(node.initializer);
      if (name === 'text') addUnwrapped(node.initializer);
      if (name === 'options' && ts.isObjectLiteralExpression(node.initializer)) {
        node.initializer.properties.filter(ts.isPropertyAssignment).forEach(p => addKey(p.initializer));
      }
    } else if (ts.isCallExpression(node)) {
      const callee = node.expression;
      const name = ts.isPropertyAccessExpression(callee) ? callee.name.text : ts.isIdentifier(callee) ? callee.text : '';
      if (name === 't' && node.arguments[0]) addKey(node.arguments[0]);
      if (TEXT_CALLS.has(name) && node.arguments[0]) addUnwrapped(node.arguments[0]);
      if (name === 'addOption' && node.arguments[1]) addUnwrapped(node.arguments[1]);
      if (HELPER_ARGS[name]) node.arguments.slice(0, HELPER_ARGS[name]).forEach(addKey);
    } else if (ts.isNewExpression(node) && node.expression.getText() === 'Notice' && node.arguments?.[0]) {
      addUnwrapped(node.arguments[0]);
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return { keys, unwrapped };
}

export function checkSources(files, { en, ja, properNouns }) {
  const known = new Set([...en, ...properNouns]);
  const used = new Set();
  const errors = [];
  for (const [name, source] of files) {
    const { keys, unwrapped } = scanSource(name, source);
    for (const { text, at } of keys) {
      used.add(text);
      if (!known.has(text)) errors.push(`${at}  not in src/i18n/en.ts: ${JSON.stringify(text)}`);
    }
    for (const { text, at } of unwrapped) errors.push(`${at}  wrap in t(): ${text}`);
  }
  for (const key of en) {
    if (!ja[key]?.trim()) errors.push(`src/i18n/ja.ts  no translation: ${JSON.stringify(key)}`);
  }
  const stale = [...en].filter(key => !used.has(key));
  return { errors, stale };
}

export function readSources() {
  const src = path.join(root, 'src');
  return fs.readdirSync(src, { recursive: true })
    .filter(file => file.endsWith('.ts') && !file.startsWith('i18n'))
    .map(file => [path.join('src', file), fs.readFileSync(path.join(src, file), 'utf8')]);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const catalog = await loadCatalog();
  const { errors, stale } = checkSources(readSources(), catalog);
  stale.forEach(key => console.warn(`warning: unused key ${JSON.stringify(key)}`));
  errors.forEach(error => console.error(error));
  console.log(errors.length ? `${errors.length} untranslated string(s)` : `i18n OK: ${catalog.en.length} strings translated`);
  process.exitCode = errors.length ? 1 : 0;
}
