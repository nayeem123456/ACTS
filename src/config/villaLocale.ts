export type VillaLanguage = 'en' | 'ar'
export const villaSlug = 'villa-renovation-refurbishment'
export const villaPaths = {
  en: '/services/villa-renovation-refurbishment',
  ar: '/ar/services/villa-renovation-refurbishment',
} as const

export function villaLanguageForPath(pathname: string): VillaLanguage | undefined {
  const path = pathname.replace(/\/+$/, '')
  return path === villaPaths.ar ? 'ar' : path === villaPaths.en ? 'en' : undefined
}
