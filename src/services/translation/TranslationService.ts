// Translate dynamic content (e.g. LLM treatment plans) into Ghanaian languages.

export interface TranslationService {
  translate(text: string, targetLocale: string): Promise<string>;
  supportedLocales(): Promise<string[]>;
}
