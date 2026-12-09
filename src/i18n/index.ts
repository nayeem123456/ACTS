import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './locales/en'
import ar from './locales/ar'
import { serviceLocaleForPath, type VillaLanguage } from '../config/villaLocale'

const STORAGE_KEY = 'acts-lang'

export function getPreferredLanguage(): VillaLanguage {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'ar' ? 'ar' : 'en'
  } catch {
    return 'en'
  }
}

export function setPreferredLanguage(lang: VillaLanguage) {
  try {
    localStorage.setItem(STORAGE_KEY, lang)
  } catch {
    // Local storage is optional; the visible switch still works.
  }
  void i18n.changeLanguage(lang)
}

const savedLang = typeof window !== 'undefined'
  ? serviceLocaleForPath(window.location.pathname)?.lang ?? getPreferredLanguage()
  : 'en'

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    ar: { translation: ar },
  },
  lng: savedLang,
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
})

i18n.on('languageChanged', (lang) => {
  const html = document.documentElement
  html.lang = lang
  html.dir = lang === 'ar' ? 'rtl' : 'ltr'
})

// Set initial dir/lang
if (typeof document !== 'undefined') {
  document.documentElement.lang = savedLang
  document.documentElement.dir = savedLang === 'ar' ? 'rtl' : 'ltr'
}

export default i18n
