/**
 * Translate locale files using Khaya AI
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

async function translateText(text: string, sourceLang: string, targetLang: string): Promise<string> {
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
      console.warn(`⚠ Translation failed for "${text}": ${response.status}`);
      return text;
    }

    const translatedText = await response.text();
    // API returns JSON string, remove outer quotes if present
    const cleaned = translatedText.replace(/^"(.*)"$/s, '$1');
    return cleaned || text;
  } catch (error) {
    console.warn(`⚠ Translation error: ${error instanceof Error ? error.message : 'unknown'}`);
    return text;
  }
}

async function translateObject(
  obj: LocaleObject,
  sourceLang: string,
  targetLang: string,
  path: string[] = []
): Promise<LocaleObject> {
  const result: LocaleObject = {};

  for (const [key, value] of Object.entries(obj)) {
    const currentPath = [...path, key];
    const pathStr = currentPath.join('.');

    if (typeof value === 'string') {
      console.log(`[${pathStr}] Translating: "${value}"`);
      result[key] = await translateText(value, sourceLang, targetLang);
      // Small delay to respect rate limits
      await new Promise(resolve => setTimeout(resolve, 50));
    } else if (Array.isArray(value)) {
      console.log(`[${pathStr}] Translating array (${value.length} items)`);
      result[key] = await Promise.all(
        value.map((item: string | object, i: number) => {
          if (typeof item === 'string') {
            return translateText(item, sourceLang, targetLang);
          } else if (typeof item === 'object') {
            return translateObject(item as LocaleObject, sourceLang, targetLang, [...currentPath, i.toString()]);
          }
          return item;
        })
      );
    } else if (typeof value === 'object' && value !== null) {
      result[key] = await translateObject(value as LocaleObject, sourceLang, targetLang, currentPath);
    }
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

  const sourceFile = path.join(process.cwd(), `src/core/i18n/locales/${sourceLang}.json`);
  const targetFile = path.join(process.cwd(), `src/core/i18n/locales/${targetLang}.json`);

  if (!fs.existsSync(sourceFile)) {
    console.error(`Error: Source locale file not found: ${sourceFile}`);
    process.exit(1);
  }

  console.log(`\n📖 Translating ${sourceLang} → ${targetLang}`);
  console.log(`📂 Source: ${sourceFile}`);
  console.log(`📂 Target: ${targetFile}\n`);

  try {
    const sourceLocale = JSON.parse(fs.readFileSync(sourceFile, 'utf-8'));
    console.log(`✓ Loaded source locale with ${Object.keys(sourceLocale).length} top-level keys\n`);

    console.log('🔄 Translating strings...\n');
    const translatedLocale = await translateObject(sourceLocale, sourceLang, targetLang);

    fs.writeFileSync(targetFile, JSON.stringify(translatedLocale, null, 2));
    console.log(`\n✅ Translation complete!`);
    console.log(`📝 Saved to: ${targetFile}`);
  } catch (error) {
    console.error('❌ Translation failed:', error);
    process.exit(1);
  }
}

main();
