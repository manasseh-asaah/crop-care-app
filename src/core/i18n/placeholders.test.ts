// Machine translation rewrites interpolation tokens. It rendered the variable
// names as Twi words ({{crop}} became {{nnɔbae}}, {{name}} became {din}}) and
// dropped closing braces, so i18next had nothing to substitute and printed the
// raw token on screen. Every locale must carry the same placeholders as the
// English source it was translated from.
//
// The locale JSON is read from disk rather than through ./index, because that
// module pulls in react-i18next and expo-localization, and therefore
// react-native, which this environment cannot parse.

import fs from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

const LOCALE_DIR = path.join(__dirname, 'locales');
const PLACEHOLDER = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;

function load(file: string): unknown {
  return JSON.parse(fs.readFileSync(path.join(LOCALE_DIR, file), 'utf-8'));
}

function placeholders(s: string): string[] {
  return [...s.matchAll(PLACEHOLDER)].map((m) => m[1]).sort();
}

type Entry = { key: string; en: string; other: string };

function pairs(en: unknown, other: unknown, at: string[] = []): Entry[] {
  const out: Entry[] = [];
  if (typeof en === 'string') {
    if (typeof other === 'string') out.push({ key: at.join('.'), en, other });
    return out;
  }
  if (Array.isArray(en)) {
    en.forEach((item, i) => out.push(...pairs(item, (other as unknown[])?.[i], [...at, String(i)])));
    return out;
  }
  if (en && typeof en === 'object') {
    for (const [k, v] of Object.entries(en)) {
      out.push(...pairs(v, (other as Record<string, unknown>)?.[k], [...at, k]));
    }
  }
  return out;
}

const english = load('en.json');
const others = fs
  .readdirSync(LOCALE_DIR)
  .filter((f) => f.endsWith('.json') && f !== 'en.json');

describe('locale files', () => {
  it('ships at least one translation besides English', () => {
    expect(others.length).toBeGreaterThan(0);
  });
});

describe.each(others)('%s placeholders', (file) => {
  const entries = pairs(english, load(file));

  it('has strings to check', () => {
    expect(entries.length).toBeGreaterThan(0);
  });

  it('carries the same placeholders as English', () => {
    const broken = entries
      .filter((e) => placeholders(e.en).join(',') !== placeholders(e.other).join(','))
      .map((e) => `${e.key}\n    en: ${e.en}\n    ${file}: ${e.other}`);
    expect(broken, `placeholder mismatch:\n  ${broken.join('\n  ')}`).toEqual([]);
  });

  it('leaves no stray or half-closed braces', () => {
    const stray = entries
      .filter((e) => /[{}]/.test(e.other.replace(PLACEHOLDER, '')))
      .map((e) => `${e.key}: ${e.other}`);
    expect(stray, `malformed braces:\n  ${stray.join('\n  ')}`).toEqual([]);
  });
});
