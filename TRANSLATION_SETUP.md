# Khaya AI Translation Setup

This guide explains how to set up and use Khaya AI for translating the app into Twi and other Ghanaian languages.

## Quick Start

### 1. Get Your Khaya API Key

1. Go to [Khaya AI Developer Portal](https://translation.ghananlp.org/)
2. Sign up for a free account
3. Get your API key (free tier includes **100 API calls** for testing)
4. Copy your `.env` file from `.env.example` if you haven't already:
   ```bash
   cp .env.example .env
   ```
5. Add your Khaya API key to `.env`:
   ```env
   KHAYA_API_KEY=your_api_key_here
   ```

### 2. Translate Strings to Twi (or other languages)

The `scripts/translate-locale.ts` script translates your English strings to any supported language.

**Before running:**
- Make sure you have `tsx` installed (should be available via `npx`)
- Ensure `KHAYA_API_KEY` is in your `.env`

**To translate English → Twi:**
```bash
export KHAYA_API_KEY=your_api_key_here
npx tsx scripts/translate-locale.ts en tw
```

This will:
1. Read `src/core/i18n/locales/en.json`
2. Send each string to Khaya AI for translation
3. Create `src/core/i18n/locales/tw.json` with translated strings
4. Batch requests to avoid rate limiting

**For other languages:**
```bash
# English → Ewe
npx tsx scripts/translate-locale.ts en ee

# English → Ga
npx tsx scripts/translate-locale.ts en gaa

# English → Dagbani
npx tsx scripts/translate-locale.ts en dag

# English → Hausa
npx tsx scripts/translate-locale.ts en ha
```

## Current Status

**Twi Translation:** ✅ **INCLUDED** (manually curated in `src/core/i18n/locales/tw.json`)

The app currently ships with a hand-translated Twi locale. When you run the translation script with your API key, it will refine and improve these translations based on Khaya AI's models.

## How It Works in the App

### Setting Language

The app detects the device's language and defaults to English. Users can change it via the drawer menu:

```typescript
// In any component
import { useAppStore } from '@/core/store/appStore';

function LanguageSwitcher() {
  const { language, setLanguage } = useAppStore();
  
  return (
    <Pressable onPress={() => setLanguage('tw')}>
      <Text>Switch to Twi</Text>
    </Pressable>
  );
}
```

### Using Translations in Components

Use `react-i18next` to access translated strings:

```typescript
import { useTranslation } from 'react-i18next';

export function DiseaseName({ cropCode }: { cropCode: string }) {
  const { t } = useTranslation();
  
  return <Text>{t(`crops.${cropCode}`)}</Text>;
  // If language is 'tw', renders Twi translation
  // Falls back to English if key doesn't exist
}
```

### Runtime Translation (Optional)

If you need to translate dynamic content at runtime, use the translation service:

```typescript
import { useServices } from '@/hooks/useServices';

export function DynamicTranslation({ text, targetLang }: { text: string; targetLang: string }) {
  const services = useServices();
  const [translated, setTranslated] = useState(text);

  useEffect(() => {
    services.translation.translate(text, 'en', targetLang).then(setTranslated);
  }, [text, targetLang]);

  return <Text>{translated}</Text>;
}
```

## Supported Languages

Khaya AI supports the following African languages:

| Code | Language |
|---|---|
| `en` | English (base) |
| `tw` | Twi (Ghana) |
| `ee` | Ewe (Ghana) |
| `gaa` | Ga (Ghana) |
| `dag` | Dagbani (Ghana) |
| `ha` | Hausa (Nigeria) |

## Cost & Rate Limits

**Free Tier:**
- 100 API calls per month
- Perfect for translating your entire app's static strings (~300 strings)

**After Free Tier:**
- Pay-as-you-go pricing
- Check [Khaya AI Pricing](https://www.khaya.ai/pricing) for current rates

## Troubleshooting

### "KHAYA_API_KEY not set"
Make sure your `.env` file has `KHAYA_API_KEY=your_key_here` and you've run:
```bash
export KHAYA_API_KEY=your_api_key_here
```

### Translation looks wrong
Khaya AI is a neural translation model — it's not perfect. You can:
1. Manually edit the JSON file after translation
2. Run the script again to refine translations
3. Report issues to the Khaya team

### Script takes a long time
The script batches requests and adds delays to avoid rate limiting. This is normal for large locale files.

## Next Steps

1. ✅ Get API key from Khaya AI
2. ✅ Set `KHAYA_API_KEY` in `.env`
3. ✅ Run the translation script for your target language
4. ✅ Review translations and hand-edit if needed
5. ✅ Test the app with the new language

## Notes

- The adapter is wired into the services registry and ready to use
- Translations are cached in locale JSON files (fully offline after loading)
- No runtime translation happens by default — all strings are pre-translated
- The app gracefully falls back to English if a translation is missing

## Resources

- [Khaya AI Developer Portal](https://translation.ghananlp.org/)
- [Khaya AI API Details](https://translation.ghananlp.org/api-details)
- [i18next Documentation](https://www.i18next.com/)
- [react-i18next Documentation](https://react.i18next.com/)
