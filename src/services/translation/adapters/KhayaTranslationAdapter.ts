import type { TranslationService } from '../TranslationService';

interface KhayaConfig {
  apiKey: string;
  baseUrl?: string;
}

const SUPPORTED_LANGUAGES = ['en', 'tw', 'ee', 'gaa', 'dag', 'ha'];

export class KhayaTranslationAdapter implements TranslationService {
  private apiKey: string;
  private baseUrl: string;

  capabilities = {
    supportedLanguages: SUPPORTED_LANGUAGES,
  };

  constructor(config: KhayaConfig) {
    this.apiKey = config.apiKey;
    this.baseUrl = config.baseUrl || 'https://translation.ghananlp.org/api/v1';
  }

  async translate(
    text: string,
    sourceLanguage: string,
    targetLanguage: string
  ): Promise<string> {
    if (!text.trim()) return text;
    if (sourceLanguage === targetLanguage) return text;

    try {
      const response = await fetch(`${this.baseUrl}/translate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          text,
          source_language: sourceLanguage,
          target_language: targetLanguage,
        }),
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(`Khaya API error: ${response.status} ${JSON.stringify(error)}`);
      }

      const data = await response.json();
      return data.translated_text || text;
    } catch (error) {
      console.error('Translation failed:', error);
      // Fail gracefully - return original text
      return text;
    }
  }

  async batchTranslate(
    texts: string[],
    sourceLanguage: string,
    targetLanguage: string
  ): Promise<string[]> {
    // Translate multiple strings, with batching to respect rate limits
    const results: string[] = [];
    const batchSize = 5;

    for (let i = 0; i < texts.length; i += batchSize) {
      const batch = texts.slice(i, i + batchSize);
      const batchResults = await Promise.all(
        batch.map(text => this.translate(text, sourceLanguage, targetLanguage))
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
