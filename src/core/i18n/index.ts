// i18n setup. English base; add a Ghanaian locale via locales/<code>.json.

import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'expo-localization';

import en from './locales/en.json';
import tw from './locales/tw.json';

export const resources = {
  en: { translation: en },
  tw: { translation: tw },
} as const;

export type AppLocale = keyof typeof resources;

export function initI18n(): typeof i18n {
  const device = getLocales()[0]?.languageCode ?? 'en';
  const lng = (device in resources ? device : 'en') as AppLocale;

  // eslint-disable-next-line import/no-named-as-default-member -- i18next's instance API is the default export
  i18n.use(initReactI18next).init({
    resources,
    lng,
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
    returnNull: false,
  });
  return i18n;
}

export default i18n;
