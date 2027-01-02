import process from "node:process"
import { Buffer } from "node:buffer"
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import ts from 'typescript'

const dist = resolve('dist')
const template = await readFile(resolve(dist, 'index.html'), 'utf8')
const domain = (process.env.VITE_SITE_DOMAIN || 'https://aftabchandiotecnicalservices.ae').replace(/\/+$/, '')
const loadSourceData = async (file, mapInput = (input) => input) => {
  const input = mapInput(await readFile(resolve(file), 'utf8'))
  const { outputText } = ts.transpileModule(input, { compilerOptions: { module: ts.ModuleKind.ESNext } })
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`)
}
const { localizedServiceRoutes, epoxySlug, landscapingSlug, mechanicalSlug, poolSlug, villaSlug } = await loadSourceData('src/config/villaLocale.ts')
const { dubaiServiceSeo, landscapingPlanningGuide, landscapingQuoteGuide, poolPlanningGuide, poolGalleryExample, signboardQuoteGuide, villaGalleryExample, villaPlanningGuide } = await loadSourceData('src/data/dubaiServiceSeo.ts')

const { serviceCategories, getServiceBySlug } = await loadSourceData('src/data/services.ts')
const { default: en } = await loadSourceData('src/i18n/locales/en.ts')
const { default: ar } = await loadSourceData('src/i18n/locales/ar.ts')
const { siteConfig: contactSite } = await loadSourceData('src/config/site.ts', (source) =>
  source.replaceAll('import.meta.env.', 'process.env.'))
const { buildOrganizationSchema, buildOrganizationProvider } = await loadSourceData('src/data/organizationSchema.ts')
const serviceProvider = buildOrganizationProvider(domain, contactSite)

function esc(value) {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char])
}

function replace(html, pattern, replacement) {
  if (!pattern.test(html)) throw new Error(`Cannot locate service HTML template element: ${pattern}`)
  return html.replace(pattern, () => replacement)
}

const localeRoutes = localizedServiceRoutes.flatMap(({ slug, paths }) =>
  Object.entries(paths).map(([lang, path]) => ({ lang, path, slug, paths })))
const technicalServices = {
  [mechanicalSlug]: [['plumbing', 'Plumbing', 'السباكة'], ['hvac', 'HVAC', 'التكييف والتهوية'], ['annual-maintenance', 'Annual maintenance', 'الصيانة السنوية']],
  [epoxySlug]: [['civil-works', 'Civil works', 'الأعمال المدنية'], ['interior-painting', 'Interior painting', 'الدهانات الداخلية']],
}
const addedLocaleKeys = { 'civil-works': 'civilWorks', 'fencing-works': 'fencingWorks', 'cement-board-partitions': 'cementBoardPartitions', carpentry: 'carpentry', 'annual-maintenance': 'annualMaintenance', 'electrical-works': 'electricalWorks', 'parking-sheds': 'parkingSheds', 'solar-systems': 'solarSystems', plumbing: 'plumbing', 'renovation-refurbishment': 'generalRenovation', 'home-automation': 'homeAutomation', 'signboard-works': 'signboardWorks', 'air-conditioning': 'airConditioning', hvac: 'hvac' }
const technicalRoutes = Object.keys(technicalServices).filter((slug) => !localizedServiceRoutes.some((entry) => entry.slug === slug)).map((slug) => ({
  lang: 'en', path: `/services/${slug}`, slug,
}))

for (const { lang, path, slug, paths } of [...localeRoutes, ...technicalRoutes]) {
  const isVilla = slug === villaSlug
  const other = lang === 'ar' ? 'en' : 'ar'
  const dir = lang === 'ar' ? 'rtl' : 'ltr'
  const { heading, description, quoteHelp } = dubaiServiceSeo[slug][lang]
  const title = esc(`${heading} | ACTS UAE`)
  const canonical = esc(domain + path)
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: heading,
    description,
    url: domain + path,
    provider: serviceProvider,
  }
  const schemaScript = `<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>`
  // React replaces the fallback root with its own Service JSON-LD on startup.
  const languageNav = paths ? `<nav${isVilla ? '' : ' style="min-height:44px;margin-bottom:12px"'} aria-label="${lang === 'ar' ? 'اللغة' : 'Language'}"><a data-${isVilla ? 'villa' : slug === poolSlug ? 'pool' : slug === mechanicalSlug ? 'mechanical' : slug === epoxySlug ? 'epoxy' : slug === landscapingSlug ? 'landscaping' : 'service'}-switch href="${paths[other]}" hreflang="${other}" lang="${other}">${other === 'ar' ? 'العربية' : 'English'}</a></nav>` : ''
  const technicalLinks = technicalServices[slug]
  const addedKey = addedLocaleKeys[slug]
  const addedRelated = addedKey ? getServiceBySlug(slug).relatedSlugs.map((relatedSlug) => {
    const related = getServiceBySlug(relatedSlug)
    if (!related) throw new Error(`Missing related service: ${relatedSlug}`)
    const localRoute = localizedServiceRoutes.find((entry) => entry.slug === relatedSlug)
    const linkPath = localRoute?.paths[lang] ?? `/services/${relatedSlug}`
    const bundle = lang === 'ar' && localRoute ? ar : en
    const label = related.nameKey.split('.').reduce((entry, part) => entry?.[part], bundle)
    return `<li><a href="${esc(linkPath)}" hreflang="${lang === 'ar' && localRoute ? 'ar' : 'en'}">${esc(label)}${lang === 'ar' && !localRoute ? ' (بالإنجليزية)' : ''}</a></li>`
  }).join('') : null
  const relatedNav = addedRelated !== null
    ? `<nav aria-label="${lang === 'ar' ? 'خدمات ذات صلة' : 'Related services'}"><ul>${addedRelated}</ul></nav>`
    : technicalLinks
    ? lang === 'ar'
      ? `<nav aria-label="${slug === mechanicalSlug ? 'خدمات ذات صلة' : 'خدمات ذات صلة باللغة الإنجليزية'}"><ul>${technicalLinks.map(([linkSlug, , label]) => slug === mechanicalSlug && localizedServiceRoutes.some((entry) => entry.slug === linkSlug)
          ? `<li><a href="/ar/services/${esc(linkSlug)}" hreflang="ar">${esc(label)}</a></li>`
          : `<li><a href="/services/${esc(linkSlug)}" hreflang="en">${esc(label)} (بالإنجليزية)</a></li>`).join('')}</ul></nav>`
      : `<nav aria-label="Related services"><ul>${technicalLinks.map(([linkSlug, label]) => `<li><a href="/services/${esc(linkSlug)}">${esc(label)}</a></li>`).join('')}</ul></nav>`
    : `<nav aria-label="${lang === 'ar' ? 'خدمات ذات صلة' : 'Related services'}"><ul>${localeRoutes.filter((entry) => entry.lang === lang && !Object.hasOwn(addedLocaleKeys, entry.slug) && (
      !Object.hasOwn(technicalServices, entry.slug) ||
      (isVilla && entry.slug === mechanicalSlug && getServiceBySlug(slug).relatedSlugs.includes(entry.slug))
    )).reverse()
      .filter((entry) => entry.path !== path)
      .map((entry) => `<li><a href="${esc(entry.path)}">${esc(dubaiServiceSeo[entry.slug][lang].heading)}</a></li>`).join('')}</ul></nav>`
  const galleryData = isVilla ? villaGalleryExample : slug === poolSlug ? poolGalleryExample : null
  const example = galleryData?.[lang]
  const galleryId = isVilla ? 'villa-gallery-example-title' : 'pool-gallery-example-title'
  const gallerySection = galleryData && example
    ? `<section aria-labelledby="${galleryId}"><h2 id="${galleryId}">${esc(example.heading)}</h2><p>${esc(example.description)}</p><a href="${esc(galleryData.path)}">${esc(example.linkLabel)}</a></section>`
    : ''
  const guide = isVilla ? villaPlanningGuide[lang] : slug === poolSlug ? poolPlanningGuide[lang] : slug === landscapingSlug ? landscapingPlanningGuide[lang] : null
  const guideId = isVilla ? 'villa-planning-guide-title' : slug === landscapingSlug ? 'landscaping-planning-guide-title' : 'pool-planning-guide-title'
  const planningSection = guide
    ? `<section aria-labelledby="${guideId}"><h2 id="${guideId}">${esc(guide.heading)}</h2>${guide.questions.map(({ question, answer }) => `<h3>${esc(question)}</h3><p>${esc(answer)}</p>`).join('')}${isVilla ? '<ul>' + villaPlanningGuide[lang].sources.map(({ label, url }) => `<li><a href="${esc(url)}">${esc(label)}</a></li>`).join('') + '</ul>' : ''}${guide.source ? `<a href="${esc(guide.source.url)}">${esc(guide.source.label)}</a>` : ''}</section>`
    : ''
  const quoteGuide = landscapingQuoteGuide[lang]
  const quoteSection = slug === landscapingSlug
    ? `<section aria-labelledby="landscaping-quote-guide-title"><h2 id="landscaping-quote-guide-title">${esc(quoteGuide.heading)}</h2><p>${esc(quoteGuide.answer)}</p></section>`
    : ''
  const poolPhoto = slug === poolSlug ? getServiceBySlug(slug) : null
  const poolImage = poolPhoto
    ? `<img src="${esc(poolPhoto.imageUrl)}" alt="${esc(lang === 'ar' ? 'حمام سباحة مكتمل مع موزاييك وعشب صناعي وحديقة منسقة' : poolPhoto.alt)}" width="960" height="1280" loading="lazy" decoding="async" style="display:block;width:100%;max-width:35rem;height:auto;margin-top:1rem" />`
    : ''
  const localeServices = (lang === 'ar' ? ar : en).services
  const serviceScope = slug === mechanicalSlug ? localeServices.mechanicalWorks.workTypes
    : slug === poolSlug ? localeServices.swimmingPool.workTypes
    : slug === landscapingSlug ? localeServices.landscaping.workTypes
    : isVilla ? localeServices.villaRenovation.workTypes : addedKey ? localeServices[addedKey].workTypes : null
  const scopeHeading = lang === 'ar' ? 'نطاق الأعمال والمهام المشمولة' : 'Scope of Work & Capabilities'
  const scopeId = slug === poolSlug ? 'pool-scope-title'
    : slug === landscapingSlug ? 'landscaping-scope-title'
    : isVilla ? 'villa-scope-title' : addedKey ? slug + '-scope-title' : 'mechanical-scope-title'
  const scopeSection = serviceScope ? `<section aria-labelledby="${scopeId}"><h2 id="${scopeId}">${esc(scopeHeading)}</h2><ul>${serviceScope.map((item) => `<li>${esc(item)}</li>`).join('')}</ul></section>` : ''
  const annualBody = slug === 'annual-maintenance' ? `<p>${esc(localeServices.annualMaintenance.body)}</p>` : slug === 'electrical-works' ? `<p>${esc(localeServices.electricalWorks.body)}</p>` : slug === 'parking-sheds' ? `<p>${esc(localeServices.parkingSheds.body)}</p>` : slug === 'solar-systems' ? `<p>${esc(localeServices.solarSystems.body)}</p>` : slug === 'renovation-refurbishment' ? `<p>${esc(localeServices.generalRenovation.body)}</p>`  : slug === 'home-automation' ? `<p>${esc(localeServices.homeAutomation.body)}</p>` : slug === 'signboard-works' ? `<p>${esc(localeServices.signboardWorks.body)}</p>` : slug === 'air-conditioning' ? `<p>${esc(localeServices.airConditioning.body)}</p>` : slug === 'hvac' ? `<p>${esc(localeServices.hvac.body)}</p>` : ''
  const signboardGuide = slug === 'signboard-works' ? `<section aria-labelledby="signboard-quote-guide-title"><h2 id="signboard-quote-guide-title">${esc(signboardQuoteGuide[lang].heading)}</h2><p>${esc(signboardQuoteGuide[lang].answer)}</p></section>` : ''
  const root = `<div id="root">${schemaScript}<main style="max-width:50rem;margin:3rem auto;padding:1rem">${languageNav}<h1>${esc(heading)}</h1><p>${esc(description)}</p>${annualBody}<p>${esc(quoteHelp)}</p><a href="/contact">${lang === 'ar' ? 'تواصل مع أكتس' : 'Contact ACTS'}</a>${poolImage}${scopeSection}${relatedNav}${planningSection}${quoteSection}${signboardGuide}${gallerySection}</main></div>`
  const alternates = paths ? Object.entries(paths).map(([language, localePath]) => `<link rel="alternate" hreflang="${language}" href="${esc(domain + localePath)}" data-acts-locale-alternate="true" />`).join('') : ''
  let html = replace(template, /<html lang="en" dir="ltr">/, `<html lang="${lang}" dir="${dir}">`)
  html = replace(html, /<title>.*?<\/title>/, `<title>${title}</title>`)
  // The shared SPA shell intentionally has no canonical. Generated service
  // documents get their own canonical; only translated pairs get alternates.
  if (/<link\b[^>]*\brel=["']canonical["']/i.test(html)) {
    throw new Error('The shared SPA shell must not declare a canonical URL')
  }
  html = replace(html, /<\/head>/i, `<link rel="canonical" href="${canonical}" />${alternates}\n</head>`)
  const meta = {
    'name:description': description,
    'property:og:title': `${heading} | ACTS UAE`,
    'property:og:description': description,
    'property:og:url': domain + path,
    'property:og:locale': `${lang}_AE`,
    'name:twitter:title': `${heading} | ACTS UAE`,
    'name:twitter:description': description,
    ...(poolPhoto ? {
      'property:og:image': domain + poolPhoto.imageUrl,
      'name:twitter:image': domain + poolPhoto.imageUrl,
    } : {}),
  }
  for (const [key, value] of Object.entries(meta)) {
    const [attribute, name] = key.split(/:(.*)/s)
    html = replace(html, new RegExp(`<meta ${attribute}="${name}" content="[^"]*"\\s*\\/?\\s*>`), `<meta ${attribute}="${name}" content="${esc(value)}" />`)
  }
  html = replace(html, /<div id="root"><\/div>/, root)
  // Flat HTML assets keep the slashless URLs used by the canonical, links and sitemap.
  const output = resolve(dist, '.' + path + '.html')
  await mkdir(dirname(output), { recursive: true })
  await writeFile(output, html)
}

// Give these existing services their English metadata before React starts.
// For selected routes, show the existing service copy before the app starts.
const mepPages = new Map([
  ['electrical-works', 'electricalWorks'],
  ['plumbing', 'plumbing'],
  ['hvac', 'hvac'],
  ['air-conditioning', 'airConditioning'],
])
const specialtyScopePages = new Map([
  ['renovation-refurbishment', 'generalRenovation'],
  ['interior-painting', 'interiorPainting'],
  ['kitchen-joinery', 'kitchenJoinery'],
  ['civil-works', 'civilWorks'],
  ['carpentry', 'carpentry'],
  ['gypsum-partitions', 'gypsumPartitions'],
  ['cement-board-partitions', 'cementBoardPartitions'],
  ['office-workstations', 'officeWorkstations'],
  ['acoustic-panels', 'acousticPanels'],
  ['parking-sheds', 'parkingSheds'],
  ['fencing-works', 'fencingWorks'],
  ['home-automation', 'homeAutomation'],
  ['underground-armoured-cable', 'undergroundCable'],
  ['signboard-works', 'signboardWorks'],
  ['pest-control', 'pestControl'],
])
// Finish the existing sitemap inventory without expanding service claims.
const compactScopePages = new Map([
  ['solar-systems', 'solarSystems'],
  ['government-e-tendering', 'eTendering'],
  ['fumigation', 'fumigation'],
])
const metadataServices = [
  ...compactScopePages,
  ...mepPages,
  ...specialtyScopePages,
  ['annual-maintenance', 'annualMaintenance'],
  ['floor-wall-tiling', 'floorWallTiling'],
]
for (const [slug, translationKey] of metadataServices) {
  if (Object.hasOwn(addedLocaleKeys, slug)) continue // Preserve the bilingual canonical and alternate HTML generated above.
  const { pageTitle, metaDescription, intro, body } = en.services[translationKey]
  const compact = compactScopePages.has(slug)
  const title = pageTitle.replace(/ — ACTS UAE$/, '') + ' | ACTS UAE'
  const path = '/services/' + slug
  const canonical = domain + path
  let html = replace(template, /<title>.*?<\/title>/, `<title>${esc(title)}</title>`)
  html = replace(html, /<\/head>/i, `<link rel="canonical" href="${esc(canonical)}" />\n</head>`)
  for (const [attribute, name, value] of [
    ['name', 'description', metaDescription],
    ['property', 'og:title', title],
    ['property', 'og:description', metaDescription],
    ['property', 'og:url', canonical],
    ['name', 'twitter:title', title],
    ['name', 'twitter:description', metaDescription],
  ]) {
    const pattern = new RegExp(`<meta ${attribute}="${name}" content="[^"]*"\\s*\\/?\\s*>`)
    html = replace(html, pattern, `<meta ${attribute}="${name}" content="${esc(value)}" />`)
  }
  if (compact) {
    const { name, description } = en.services[translationKey]
    const compactService = {
      '@context': 'https://schema.org', '@type': 'Service',
      name, description: intro, url: canonical,
      provider: serviceProvider,
    }
    const schemaScript = `<script type="application/ld+json">${JSON.stringify(compactService).replace(/</g, '\\u003c')}</script>`
    const related = getServiceBySlug(slug).relatedSlugs.map((relatedSlug) => {
      const service = getServiceBySlug(relatedSlug)
      if (!service) throw new Error(`Missing related service: ${relatedSlug}`)
      const label = service.nameKey.split('.').reduce((entry, part) => entry?.[part], en)
      return `<li><a href="/services/${esc(relatedSlug)}">${esc(label)}</a></li>`
    }).join('')
    const root = `<div id="root">${schemaScript}<main style="max-width:50rem;margin:3rem auto;padding:1rem"><h1>${esc(name)}</h1><p>${esc(description)}</p><p><a href="/contact">Contact ACTS</a></p><nav aria-label="Related services"><ul>${related}</ul></nav></main></div>`
    html = replace(html, /<div id="root"><\/div>/, root)
  }
  if (slug === 'floor-wall-tiling' || slug === 'annual-maintenance' || mepPages.has(slug) || specialtyScopePages.has(slug)) {
    const serviceSchema = {
      '@context': 'https://schema.org', '@type': 'Service',
      name: (mepPages.has(slug) || specialtyScopePages.has(slug)) ? en.services[translationKey].name : pageTitle, description: metaDescription, url: canonical,
      provider: serviceProvider,
    }
    const annualScope = slug === 'annual-maintenance'
      ? `<h2>What the contract covers</h2><ul>${en.services[translationKey].workTypes.map((item) => `<li>${esc(item)}</li>`).join('')}</ul><nav aria-label="Related services"><ul><li><a href="/services/electrical-works">Electrical works</a></li><li><a href="/services/plumbing">Plumbing</a></li><li><a href="/services/hvac">HVAC</a></li></ul></nav>`
      : ''
    const specialtyScope = specialtyScopePages.has(slug)
      ? `<h2>What we do</h2><ul>${en.services[translationKey].workTypes.map((item) => `<li>${esc(item)}</li>`).join('')}</ul><nav aria-label="Related services"><ul>${getServiceBySlug(slug).relatedSlugs.map((relatedSlug) => {
        const related = getServiceBySlug(relatedSlug)
        if (!related) throw new Error(`Missing related service: ${relatedSlug}`)
        const label = related.nameKey.split('.').reduce((entry, part) => entry?.[part], en)
        return `<li><a href="/services/${esc(relatedSlug)}">${esc(label)}</a></li>`
      }).join('')}</ul></nav>`
      : ''
    const serviceScope = mepPages.has(slug)
      ? `<h2>What we do</h2><ul>${en.services[translationKey].workTypes.map((item) => `<li>${esc(item)}</li>`).join('')}</ul><nav aria-label="Related services"><ul>${slug === 'air-conditioning' ? '<li><a href="/services/hvac">HVAC systems</a></li>' : slug === 'hvac' ? '<li><a href="/services/air-conditioning">Air conditioning</a></li>' : ''}<li><a href="/services/mechanical-works">Mechanical works</a></li><li><a href="/services/annual-maintenance">Annual maintenance</a></li></ul></nav>`
      : annualScope || specialtyScope
    const signboardQuote = slug === 'signboard-works'
      ? `<section aria-labelledby="signboard-quote-guide-title"><h2 id="signboard-quote-guide-title">${esc(signboardQuoteGuide.en.heading)}</h2><p>${esc(signboardQuoteGuide.en.answer)}</p></section>`
      : ''
    const heading = (mepPages.has(slug) || specialtyScopePages.has(slug)) ? en.services[translationKey].name : pageTitle
    const fallback = `<div id="root"><script type="application/ld+json">${JSON.stringify(serviceSchema).replace(/</g, '\\u003c')}</script><main style="max-width:50rem;margin:3rem auto;padding:1rem"><h1>${esc(heading)}</h1><p>${esc(intro)}</p><p>${esc(body)}</p><a href="/contact">Contact ACTS</a>${serviceScope}${signboardQuote}</main></div>`
    html = replace(html, /<div id="root"><\/div>/, fallback)
  }
  await writeFile(resolve(dist, '.' + path + '.html'), html)
}
// Use the same catalogue and labels as the interactive public directory.
const directoryPath = '/services'
const directoryTitle = 'Comprehensive Services Directory — ACTS UAE'
const directoryDescription = 'Explore ACTS technical contracting and renovation services, including villa renovation, landscaping and swimming pool construction in Dubai.'
const directoryCanonical = esc(domain + directoryPath)
const englishLabel = (key) => {
  const value = key.split('.').reduce((entry, part) => entry?.[part], en)
  if (typeof value !== 'string' || !value.trim()) throw new Error(`Missing directory label: ${key}`)
  return esc(value)
}
const directoryGroups = serviceCategories.map(({ nameKey, services }) =>
  `<section><h2>${englishLabel(nameKey)}</h2><ul>${services
    .map(({ slug, nameKey }) => `<li><a href="/services/${esc(slug)}">${englishLabel(nameKey)}</a></li>`)
    .join('')}</ul></section>`
).join('')
const arabicDirectoryLinks = `<nav aria-label="Services in Arabic"><h2 lang="ar" dir="rtl">الخدمات باللغة العربية</h2><ul>${localizedServiceRoutes
  .map(({ slug, paths }) => `<li><a href="${esc(paths.ar)}" hreflang="ar" lang="ar" dir="rtl">${esc(dubaiServiceSeo[slug].ar.heading)}</a></li>`)
  .join('')}</ul></nav>`
const directoryRoot = `<div id="root"><main style="max-width:50rem;margin:3rem auto;padding:1rem"><h1>Technical Contracting &amp; Renovation Services</h1><p>${esc(directoryDescription)}</p><nav aria-label="Dubai services">${directoryGroups}</nav>${arabicDirectoryLinks}</main></div>`
let directoryHtml = replace(template, /<title>.*?<\/title>/, `<title>${esc(directoryTitle)}</title>`)
directoryHtml = replace(directoryHtml, /<\/head>/i, `<link rel="canonical" href="${directoryCanonical}" />\n</head>`)
const directoryMeta = {
  'name:description': directoryDescription,
  'property:og:title': directoryTitle,
  'property:og:description': directoryDescription,
  'property:og:url': domain + directoryPath,
  'name:twitter:title': directoryTitle,
  'name:twitter:description': directoryDescription,
}
for (const [key, value] of Object.entries(directoryMeta)) {
  const [attribute, name] = key.split(/:(.*)/s)
  directoryHtml = replace(directoryHtml, new RegExp(`<meta ${attribute}="${name}" content="[^"]*"\\s*\\/?\\s*>`), `<meta ${attribute}="${name}" content="${esc(value)}" />`)
}
directoryHtml = replace(directoryHtml, /<div id="root"><\/div>/, directoryRoot)
await writeFile(resolve(dist, '.' + directoryPath + '.html'), directoryHtml)

// Keep the portfolio useful without JavaScript. Project media is intentionally
// excluded from the fallback until its manifest records approval.
const projectsPath = '/projects'
const projectsTitle = 'Projects Portfolio (50+ Projects) — ACTS UAE'
let projectsHtml = replace(template, /<title>.*?<\/title>/, `<title>${esc(projectsTitle)}</title>`)
projectsHtml = replace(projectsHtml, /<\/head>/i, `<link rel="canonical" href="${esc(domain + projectsPath)}" />\n</head>`)
const projectsMeta = {
  'name:description': en.projects.metaDescription,
  'property:og:title': projectsTitle,
  'property:og:description': en.projects.metaDescription,
  'property:og:url': domain + projectsPath,
  'name:twitter:title': projectsTitle,
  'name:twitter:description': en.projects.metaDescription,
}
for (const [key, value] of Object.entries(projectsMeta)) {
  const [attribute, name] = key.split(/:(.*)/s)
  projectsHtml = replace(projectsHtml, new RegExp(`<meta ${attribute}="${name}" content="[^"]*"\\s*\\/?\\s*>`), `<meta ${attribute}="${name}" content="${esc(value)}" />`)
}
const projectsLinks = [villaSlug, landscapingSlug, poolSlug, 'civil-works'].map((slug) => {
  const service = getServiceBySlug(slug)
  if (!service) throw new Error(`Unknown portfolio service: ${slug}`)
  return `<li><a href="/services/${esc(slug)}">${englishLabel(service.nameKey)}</a></li>`
}).join('')
const projectsRoot = `<div id="root"><main style="max-width:50rem;margin:3rem auto;padding:1rem"><h1>${esc(en.projects.headline)}</h1><p>${esc(en.projects.subheadline)}</p><nav aria-label="Related services"><h2>Explore services featured in the gallery</h2><ul>${projectsLinks}</ul></nav><p><a href="/contact">Contact ACTS</a></p></main></div>`
projectsHtml = replace(projectsHtml, /<div id="root"><\/div>/, projectsRoot)
await writeFile(resolve(dist, '.' + projectsPath + '.html'), projectsHtml)


const organizationJson = JSON.stringify(buildOrganizationSchema(domain, contactSite)).replace(/</g, '\\u003c')
const aboutPath = '/about'
const aboutTitle = en.about.pageTitle + ' | ACTS UAE'
let aboutHtml = replace(template, /<title>.*?<\/title>/, `<title>${esc(aboutTitle)}</title>`)
aboutHtml = replace(aboutHtml, /<\/head>/i, `<link rel="canonical" href="${esc(domain + aboutPath)}" />\n</head>`)
const aboutMeta = {
  'name:description': en.about.metaDescription,
  'property:og:title': aboutTitle,
  'property:og:description': en.about.metaDescription,
  'property:og:url': domain + aboutPath,
  'name:twitter:title': aboutTitle,
  'name:twitter:description': en.about.metaDescription,
}
for (const [key, value] of Object.entries(aboutMeta)) {
  const [attribute, ...rest] = key.split(':')
  const name = rest.join(':')
  aboutHtml = replace(aboutHtml, new RegExp(`<meta ${attribute}="${name}" content="[^"]*"\\s*\\/?\\s*>`), `<meta ${attribute}="${name}" content="${esc(value)}" />`)
}
const aboutRoot = `<div id="root"><script type="application/ld+json">${organizationJson}</script><main style="max-width:50rem;margin:3rem auto;padding:1rem"><h1>${esc(en.about.headline)}</h1><p>${esc(en.about.overviewText)}</p><nav aria-label="Explore ACTS"><ul><li><a href="/services">Explore ACTS services</a></li><li><a href="/projects">See the project gallery</a></li><li><a href="/contact">Contact ACTS</a></li></ul></nav><p><a href="tel:${esc(contactSite.phone)}">${esc(contactSite.phoneDisplay)}</a></p></main></div>`
aboutHtml = replace(aboutHtml, /<div id="root"><\/div>/, aboutRoot)
await writeFile(resolve(dist, '.' + aboutPath + '.html'), aboutHtml)

const { contactPageText } = await loadSourceData('src/data/contactPageText.ts')
const contactPath = '/contact'
const contactTitle = contactPageText.title + ' | ' + contactSite.companyName + ' UAE'
let contactHtml = replace(template, /<title>.*?<\/title>/, `<title>${esc(contactTitle)}</title>`)
contactHtml = replace(contactHtml, /<\/head>/i, `<link rel="canonical" href="${esc(domain + contactPath)}" />\n</head>`)
const contactMeta = {
  'name:description': contactPageText.description,
  'property:og:title': contactTitle,
  'property:og:description': contactPageText.description,
  'property:og:url': domain + contactPath,
  'name:twitter:title': contactTitle,
  'name:twitter:description': contactPageText.description,
}
for (const [key, value] of Object.entries(contactMeta)) {
  const [attribute, ...rest] = key.split(':')
  const name = rest.join(':')
  contactHtml = replace(contactHtml, new RegExp(`<meta ${attribute}="${name}" content="[^"]*"\\s*\\/?\\s*>`), `<meta ${attribute}="${name}" content="${esc(value)}" />`)
}
const contactRoot = `<div id="root"><main style="max-width:50rem;margin:3rem auto;padding:1rem"><h1>${esc(contactPageText.heading)}</h1><p>${esc(contactPageText.introduction)}</p><ul><li><a href="${esc('tel:' + contactSite.phone)}">Call ACTS</a></li><li><a href="${esc(contactSite.whatsappLink)}">Message ACTS on WhatsApp</a></li><li><a href="${esc('mailto:' + contactSite.email)}">Email ACTS</a></li></ul><p><a href="/services">Explore ACTS services</a></p></main></div>`
contactHtml = replace(contactHtml, /<div id="root"><\/div>/, contactRoot)
await writeFile(resolve(dist, '.' + contactPath + '.html'), contactHtml)

// Render the homepage's existing priority service links in the initial response.
// Keep the app script and other page templates unchanged.
const homepageServiceLinks = [villaSlug, poolSlug, landscapingSlug, 'home-automation'].map((slug) => {
  const service = getServiceBySlug(slug)
  if (!service) throw new Error(`Unknown homepage service: ${slug}`)
  return `<li><a href="/services/${esc(slug)}">${englishLabel(service.nameKey)}</a></li>`
}).join('')
const homepageRoot = `<div id="root"><main style="max-width:50rem;margin:3rem auto;padding:1rem"><h1>ACTS Renovation &amp; Technical Services</h1><nav aria-label="Explore ACTS services"><h2>Explore our services</h2><ul>${homepageServiceLinks}</ul><p><a href="/services">View all services</a></p></nav></main></div>`
await writeFile(resolve(dist, 'index.html'), replace(template, /<div id="root"><\/div>/, homepageRoot))
