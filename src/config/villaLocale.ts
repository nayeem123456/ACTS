export type VillaLanguage = 'en' | 'ar'
export const villaSlug = 'villa-renovation-refurbishment'
export const villaPaths = {
  en: '/services/villa-renovation-refurbishment',
  ar: '/ar/services/villa-renovation-refurbishment',
} as const

export const poolSlug = 'swimming-pool-construction'
export const poolPaths = {
  en: '/services/swimming-pool-construction',
  ar: '/ar/services/swimming-pool-construction',
} as const

export const landscapingSlug = 'landscaping'
export const landscapingPaths = {
  en: '/services/landscaping',
  ar: '/ar/services/landscaping',
} as const

export const mechanicalSlug = 'mechanical-works'
export const mechanicalPaths = {
  en: '/services/mechanical-works',
  ar: '/ar/services/mechanical-works',
} as const

export const epoxySlug = 'epoxy-floor'
export const epoxyPaths = {
  en: '/services/epoxy-floor',
  ar: '/ar/services/epoxy-floor',
} as const

export const localizedServiceRoutes = [
  { slug: villaSlug, paths: villaPaths },
  { slug: poolSlug, paths: poolPaths },
  { slug: landscapingSlug, paths: landscapingPaths },
  { slug: mechanicalSlug, paths: mechanicalPaths },
  { slug: epoxySlug, paths: epoxyPaths },
  { slug: 'civil-works', paths: { en: '/services/civil-works', ar: '/ar/services/civil-works' } },
  { slug: 'fencing-works', paths: { en: '/services/fencing-works', ar: '/ar/services/fencing-works' } },
  { slug: 'cement-board-partitions', paths: { en: '/services/cement-board-partitions', ar: '/ar/services/cement-board-partitions' } },
  { slug: 'carpentry', paths: { en: '/services/carpentry', ar: '/ar/services/carpentry' } },
  { slug: 'annual-maintenance', paths: { en: '/services/annual-maintenance', ar: '/ar/services/annual-maintenance' } },
  { slug: 'electrical-works', paths: { en: '/services/electrical-works', ar: '/ar/services/electrical-works' } },
  { slug: 'parking-sheds', paths: { en: '/services/parking-sheds', ar: '/ar/services/parking-sheds' } },
  { slug: 'solar-systems', paths: { en: '/services/solar-systems', ar: '/ar/services/solar-systems' } },
  { slug: 'plumbing', paths: { en: '/services/plumbing', ar: '/ar/services/plumbing' } },
  { slug: 'renovation-refurbishment', paths: { en: '/services/renovation-refurbishment', ar: '/ar/services/renovation-refurbishment' } },
  { slug: 'home-automation', paths: { en: '/services/home-automation', ar: '/ar/services/home-automation' } },
  { slug: 'air-conditioning', paths: { en: '/services/air-conditioning', ar: '/ar/services/air-conditioning' } },
  { slug: 'hvac', paths: { en: '/services/hvac', ar: '/ar/services/hvac' } },
  { slug: 'signboard-works', paths: { en: '/services/signboard-works', ar: '/ar/services/signboard-works' } },
] as const

export function serviceLocaleForPath(pathname: string) {
  const path = pathname.replace(/\/+$/, '')
  for (const { slug, paths } of localizedServiceRoutes) {
    if (path === paths.ar) return { slug, paths, lang: 'ar' as const }
    if (path === paths.en) return { slug, paths, lang: 'en' as const }
  }
  return undefined
}

export function servicePathForLanguage(slug: string, language: VillaLanguage) {
  return localizedServiceRoutes.find((route) => route.slug === slug)?.paths[language] ?? `/services/${slug}`
}
