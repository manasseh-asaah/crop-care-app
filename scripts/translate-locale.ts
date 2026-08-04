/**
 * Translate locale files using Khaya AI
 * Skips already-translated strings to maximize quota usage
 * Usage: npx tsx scripts/translate-locale.ts en tw
 */

import fs from 'fs';
import path from 'path';

const KHAYA_API_KEY = process.env.KHAYA_API_KEY || '';
const KHAYA_BASE_URL = 'https://translation-api.ghananlp.org/v1';

if (!KHAYA_API_KEY) {
  console.error('Error: KHAYA_API_KEY environment variable not set');
  console.error('Set it with: export KHAYA_API_KEY="your_api_key_here"');
  process.exit(1);
}

interface LocaleObject {
  [key: string]: LocaleObject | string | string[] | { [k: string]: string | { [k: string]: string } };
}

interface StringToTranslate {
  path: string[];
  value: string;
}

async function translateText(text: string, sourceLang: string, targetLang: string, debug = false): Promise<string> {
  if (!text.trim()) return text;
  if (sourceLang === targetLang) return text;

  try {
    const langPair = `${sourceLang}-${targetLang}`;
    const response = await fetch(`${KHAYA_BASE_URL}/translate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Ocp-Apim-Subscription-Key': KHAYA_API_KEY,
      },
      body: JSON.stringify({
        in: text,
        lang: langPair,
      }),
    });

    if (!response.ok) {
      if (response.status === 403) {
        console.warn(`⚠ Quota exhausted (403)`);
      } else {
        console.warn(`⚠ API error: ${response.status}`);
      }
      return text;
    }

    const translatedText = await response.text();
    const cleaned = translatedText.replace(/^"(.*)"$/s, '$1');

    if (debug && cleaned !== text) {
      console.log(`   "${text}" → "${cleaned}"`);
    }

    return cleaned || text;
  } catch (error) {
    console.warn(`⚠ Error: ${error instanceof Error ? error.message : 'unknown'}`);
    return text;
  }
}

function isTranslated(text: string, sourceText: string): boolean {
  // Check if already translated by comparing to source OR contains Twi characters
  // If different from source + looks translated (not all ASCII caps), it's translated
  if (text === sourceText) return false; // Identical = not translated
  if (/[ƆƐɔɛ]/.test(text)) return true; // Has Twi chars = translated
  // If significantly different from source, assume it's translated
  // (heuristic: translation is usually longer or has different structure)
  return text.length > 0 && text !== sourceText.toUpperCase();
}

function getNestedValue(obj: LocaleObject, path: string[]): string | undefined {
  let current: any = obj;
  for (const key of path) {
    current = current?.[key];
  }
  return typeof current === 'string' ? current : undefined;
}

function collectStrings(sourceObj: LocaleObject, targetObj: LocaleObject, path: string[] = []): StringToTranslate[] {
  const strings: StringToTranslate[] = [];

  for (const [key, value] of Object.entries(sourceObj)) {
    const currentPath = [...path, key];
    const targetValue = getNestedValue(targetObj, currentPath);

    if (typeof value === 'string') {
      // Only collect if target is missing or NOT already translated
      if (!targetValue || !isTranslated(targetValue, value)) {
        strings.push({ path: currentPath, value });
      }
    } else if (Array.isArray(value)) {
      value.forEach((item, i) => {
        const itemPath = [...currentPath, i.toString()];
        const targetItem = getNestedValue(targetObj, itemPath);
        if (typeof item === 'string') {
          if (!targetItem || !isTranslated(targetItem, item)) {
            strings.push({ path: itemPath, value: item });
          }
        } else if (typeof item === 'object' && item !== null) {
          strings.push(...collectStrings(item as LocaleObject, targetObj, itemPath));
        }
      });
    } else if (typeof value === 'object' && value !== null) {
      strings.push(...collectStrings(value as LocaleObject, targetObj, currentPath));
    }
  }

  return strings;
}

function setNestedValue(obj: LocaleObject, path: string[], value: string): void {
  let current = obj;
  for (let i = 0; i < path.length - 1; i++) {
    const key = path[i];
    if (!current[key]) {
      current[key] = {};
    }
    current = current[key] as LocaleObject;
  }
  current[path[path.length - 1]] = value;
}

async function translateLocale(
  sourceLang: string,
  targetLang: string,
  maxCalls: number = 100
): Promise<LocaleObject> {
  const sourceFile = path.join(process.cwd(), `src/core/i18n/locales/${sourceLang}.json`);
  const targetFile = path.join(process.cwd(), `src/core/i18n/locales/${targetLang}.json`);

  if (!fs.existsSync(sourceFile)) {
    console.error(`Error: Source locale file not found: ${sourceFile}`);
    process.exit(1);
  }

  const sourceLocale = JSON.parse(fs.readFileSync(sourceFile, 'utf-8'));
  let result: LocaleObject;

  // Load existing translations if they exist
  if (fs.existsSync(targetFile)) {
    result = JSON.parse(fs.readFileSync(targetFile, 'utf-8'));
    console.log(`\n📖 Updating ${sourceLang} → ${targetLang} (merging with existing)\n`);
  } else {
    result = JSON.parse(JSON.stringify(sourceLocale));
    console.log(`\n📖 Translating ${sourceLang} → ${targetLang}\n`);
  }

  // Collect only untranslated strings (checking against existing target)
  const strings = collectStrings(sourceLocale, result);

  if (strings.length === 0) {
    console.log('✅ All strings already translated!');
    return result;
  }

  console.log(`📊 API quota: ${maxCalls} calls`);
  console.log(`📋 Untranslated strings: ${strings.length}`);
  console.log(`⭐ Will translate: ${Math.min(strings.length, maxCalls)}\n`);

  const toTranslate = strings.slice(0, maxCalls);
  const skipped = strings.slice(maxCalls);

  // Translate individually
  for (let i = 0; i < toTranslate.length; i++) {
    const item = toTranslate[i];

    if (i % 10 === 0) {
      console.log(`🔄 Translating ${i + 1}/${toTranslate.length}...`);
    }

    const debug = i < 3 || i >= toTranslate.length - 3;
    const translated = await translateText(item.value, sourceLang, targetLang, debug);
    setNestedValue(result, item.path, translated);

    // Rate limiting
    if (i < toTranslate.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 50));
    }
  }

  console.log(`\n✅ Translation complete!`);
  console.log(`📊 Summary:`);
  console.log(`   ✓ Translated: ${toTranslate.length}`);
  if (skipped.length > 0) {
    console.log(`   ⏭ Remaining: ${skipped.length}`);
  }

  return result;
}

async function main() {
  const [sourceLang, targetLang] = process.argv.slice(2);

  if (!sourceLang || !targetLang) {
    console.error('Usage: npx tsx scripts/translate-locale.ts <source> <target>');
    console.error('Example: npx tsx scripts/translate-locale.ts en tw');
    process.exit(1);
  }

  const targetFile = path.join(process.cwd(), `src/core/i18n/locales/${targetLang}.json`);

  try {
    const translatedLocale = await translateLocale(sourceLang, targetLang, 100);
    fs.writeFileSync(targetFile, JSON.stringify(translatedLocale, null, 2));
    console.log(`📝 Saved to: ${targetFile}\n`);
  } catch (error) {
    console.error('❌ Translation failed:', error);
    process.exit(1);
  }
}

main();
