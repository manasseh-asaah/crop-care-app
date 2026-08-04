import type { TranslationService } from '../TranslationService';

interface KhayaConfig {
  apiKey: string;
  baseUrl?: string;
}

const SUPPORTED_LANGUAGES = ['en', 'tw', 'ee', 'gaa', 'dag', 'ha', 'fat', 'yo', 'ki', 'gur', 'luo', 'mer', 'kus'];

export class KhayaTranslationAdapter implements TranslationService {
  private apiKey: string;
  private baseUrl: string;

  capabilities = {
    supportedLanguages: SUPPORTED_LANGUAGES,
  };

  constructor(config: KhayaConfig) {
    this.apiKey = config.apiKey;
    this.baseUrl = config.baseUrl || 'https://translation-api.ghananlp.org/v1';
  }

  async supportedLocales(): Promise<string[]> {
    return SUPPORTED_LANGUAGES;
  }

  async translate(
    text: string,
    targetLanguage: string,
    sourceLanguage = 'en'
  ): Promise<string> {
    if (!text.trim()) return text;
    if (sourceLanguage === targetLanguage) return text;

    try {
      const langPair = `${sourceLanguage}-${targetLanguage}`;
      const response = await fetch(`${this.baseUrl}/translate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Ocp-Apim-Subscription-Key': this.apiKey,
        },
        body: JSON.stringify({
          in: text,
          lang: langPair,
        }),
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(`Khaya API error: ${response.status} ${JSON.stringify(error)}`);
      }

      const translatedText = await response.text();
      // API returns JSON string, remove outer quotes if present
      const cleaned = translatedText.replace(/^"(.*)"$/s, '$1');
      return cleaned || text;
    } catch (error) {
      console.error('Translation failed:', error);
      // Fail gracefully - return original text
      return text;
    }
  }

  async batchTranslate(
    texts: string[],
    targetLanguage: string,
    sourceLanguage = 'en'
  ): Promise<string[]> {
    // Translate multiple strings, with batching to respect rate limits
    const results: string[] = [];
    const batchSize = 5;

    for (let i = 0; i < texts.length; i += batchSize) {
      const batch = texts.slice(i, i + batchSize);
      const batchResults = await Promise.all(
        batch.map(text => this.translate(text, targetLanguage, sourceLanguage))
      );
      results.push(...batchResults);
      // Small delay between batches to avoid rate limiting
      if (i + batchSize < texts.length) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }

    return results;
  }
}
