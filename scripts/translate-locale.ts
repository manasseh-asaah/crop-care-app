/**
 * Translate locale files using Khaya AI
 * Prioritizes core UI strings to maximize free tier impact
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
  priority: number; // Higher = more important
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
      if (response.status === 403) {
        console.warn(`⚠ Quota exhausted (403)`);
      } else {
        console.warn(`⚠ API error: ${response.status}`);
      }
      return text;
    }

    const translatedText = await response.text();
    // API returns JSON string, remove outer quotes
    const cleaned = translatedText.replace(/^"(.*)"$/s, '$1');
    return cleaned || text;
  } catch (error) {
    console.warn(`⚠ Error: ${error instanceof Error ? error.message : 'unknown'}`);
    return text;
  }
}

function getPriority(pathStr: string): number {
  // Core UI strings get highest priority
  const parts = pathStr.split('.');
  const section = parts[0];

  // Priority tiers
  if (['tabs', 'common'].includes(section)) return 100; // Navigation/buttons
  if (['disease', 'scan', 'auth'].includes(section)) return 90; // Core flows
  if (['home', 'history', 'insights'].includes(section)) return 80; // Main screens
  if (['crops', 'severity'].includes(section)) return 70; // Data labels
  if (['onboarding', 'feedback', 'weather'].includes(section)) return 60;
  if (['premium', 'alerts', 'help', 'about'].includes(section)) return 40;
  return 20; // Misc
}

function collectStrings(obj: LocaleObject, path: string[] = []): StringToTranslate[] {
  const strings: StringToTranslate[] = [];

  for (const [key, value] of Object.entries(obj)) {
    const currentPath = [...path, key];
    const pathStr = currentPath.join('.');

    if (typeof value === 'string') {
      strings.push({ path: currentPath, value, priority: getPriority(pathStr) });
    } else if (Array.isArray(value)) {
      value.forEach((item, i) => {
        if (typeof item === 'string') {
          strings.push({
            path: [...currentPath, i.toString()],
            value: item,
            priority: getPriority(pathStr),
          });
        } else if (typeof item === 'object' && item !== null) {
          strings.push(...collectStrings(item as LocaleObject, [...currentPath, i.toString()]));
        }
      });
    } else if (typeof value === 'object' && value !== null) {
      strings.push(...collectStrings(value as LocaleObject, currentPath));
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

  if (!fs.existsSync(sourceFile)) {
    console.error(`Error: Source locale file not found: ${sourceFile}`);
    process.exit(1);
  }

  const sourceLocale = JSON.parse(fs.readFileSync(sourceFile, 'utf-8'));
  console.log(`\n📖 Translating ${sourceLang} → ${targetLang}`);
  console.log(`📊 API quota: ${maxCalls} calls (free tier)\n`);

  // Collect all strings sorted by priority
  let strings = collectStrings(sourceLocale);
  console.log(`📋 Total strings: ${strings.length}`);
  console.log(`⭐ Prioritizing most critical strings...\n`);

  // Sort by priority (descending) then alphabetically
  strings.sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    return a.path.join('.').localeCompare(b.path.join('.'));
  });

  // Take only what fits in the quota
  const toTranslate = strings.slice(0, maxCalls);
  const skipped = strings.slice(maxCalls);

  console.log(`✓ Will translate: ${toTranslate.length} strings (${Math.round((toTranslate.length / strings.length) * 100)}%)`);
  if (skipped.length > 0) {
    console.log(`⏭ Skipped: ${skipped.length} strings (will fallback to English)\n`);
  }

  // Create result object
  const result: LocaleObject = JSON.parse(JSON.stringify(sourceLocale));

  // Translate with delay to respect rate limits
  for (let i = 0; i < toTranslate.length; i++) {
    const item = toTranslate[i];
    const pathStr = item.path.join('.');

    if (i % 20 === 0) {
      console.log(`🔄 Translating ${i + 1}/${toTranslate.length}...`);
    }

    const translated = await translateText(item.value, sourceLang, targetLang);
    setNestedValue(result, item.path, translated);

    // Rate limiting: small delay between calls
    if (i < toTranslate.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 50));
    }
  }

  console.log(`\n✅ Translation complete!`);
  console.log(`📊 Summary:`);
  console.log(`   ✓ Translated: ${toTranslate.length}`);
  console.log(`   → Fallback (English): ${skipped.length}`);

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
