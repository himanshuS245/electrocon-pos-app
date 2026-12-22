import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

// In a professional POS app, translations are mission critical.
// We use synchronous imports for the core languages to ensure zero-flicker on boot.
import en from './locales/en.json';
import hi from './locales/hi.json';
import gu from './locales/gu.json';

const resources = {
  en: { translation: en },
  hi: { translation: hi },
  gu: { translation: gu },
};

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: 'en',
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false, // React already provides XSS protection
    },
    react: {
      useSuspense: false, 
    },
  });

export default i18n;
