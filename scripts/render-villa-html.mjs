import process from "node:process"
import { Buffer } from "node:buffer"
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import ts from 'typescript'

const dist = resolve('dist')
const template = await readFile(resolve(dist, 'index.html'), 'utf8')
const domain = (process.env.VITE_SITE_DOMAIN || 'https://aftabchandiotecnicalservices.ae').replace(/\/+$/, '')
const loadSourceData = async (file) => {
  const input = await readFile(resolve(file), 'utf8')
  const { outputText } = ts.transpileModule(input, { compilerOptions: { module: ts.ModuleKind.ESNext } })
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`)
}
const { localizedServiceRoutes, landscapingSlug, poolSlug, villaSlug } = await loadSourceData('src/config/villaLocale.ts')
const { dubaiServiceSeo, landscapingPlanningGuide, poolPlanningGuide, villaGalleryExample, villaPlanningGuide } = await loadSourceData('src/data/dubaiServiceSeo.ts')

const { serviceCategories, getServiceBySlug } = await loadSourceData('src/data/services.ts')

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
  'mechanical-works': [['plumbing', 'Plumbing'], ['hvac', 'HVAC'], ['annual-maintenance', 'Annual maintenance']],
  'epoxy-floor': [['civil-works', 'Civil works'], ['interior-painting', 'Interior painting']],
}
const technicalRoutes = Object.keys(technicalServices).map((slug) => ({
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
    provider: { '@type': 'Organization', name: 'ACTS', url: domain + '/' },
  }
  const schemaScript = `<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>`
  // React replaces the fallback root with its own Service JSON-LD on startup.
  const languageNav = paths ? `<nav${isVilla ? '' : ' style="min-height:44px;margin-bottom:12px"'} aria-label="${lang === 'ar' ? 'اللغة' : 'Language'}"><a data-${isVilla ? 'villa' : slug === poolSlug ? 'pool' : 'landscaping'}-switch href="${paths[other]}" hreflang="${other}" lang="${other}">${other === 'ar' ? 'العربية' : 'English'}</a></nav>` : ''
  const relatedNav = isVilla ? '' : slug === poolSlug && lang === 'ar'
    ? '<nav aria-label="خدمات ذات صلة"><ul><li><a href="/ar/services/villa-renovation-refurbishment">تجديد الفلل في دبي</a></li></ul></nav>'
    : slug === landscapingSlug && lang === 'ar'
    ? '<nav aria-label="خدمات ذات صلة"><ul><li><a href="/ar/services/villa-renovation-refurbishment">تجديد الفلل في دبي</a></li><li><a href="/ar/services/swimming-pool-construction">إنشاء مسابح في دبي</a></li></ul></nav>' : technicalServices[slug]
    ? `<nav aria-label="Related services"><ul>${technicalServices[slug].map(([linkSlug, label]) => `<li><a href="/services/${esc(linkSlug)}">${esc(label)}</a></li>`).join('')}</ul></nav>`
    : `<nav aria-label="Related services"><ul>${localeRoutes.filter((entry) => entry.lang === 'en').reverse()
    .filter((entry) => entry.path !== path)
    .map((entry) => `<li><a href="${esc(entry.path)}">${esc(dubaiServiceSeo[entry.slug].en.heading)}</a></li>`).join('')}</ul></nav>`
  const example = villaGalleryExample[lang]
  const gallerySection = isVilla
    ? `<section aria-labelledby="villa-gallery-example-title"><h2 id="villa-gallery-example-title">${esc(example.heading)}</h2><p>${esc(example.description)}</p><a href="${esc(villaGalleryExample.path)}">${esc(example.linkLabel)}</a></section>`
    : ''
  const guide = isVilla ? villaPlanningGuide[lang] : slug === poolSlug ? poolPlanningGuide[lang] : slug === landscapingSlug ? landscapingPlanningGuide[lang] : null
  const guideId = isVilla ? 'villa-planning-guide-title' : slug === landscapingSlug ? 'landscaping-planning-guide-title' : 'pool-planning-guide-title'
  const planningSection = guide
    ? `<section aria-labelledby="${guideId}"><h2 id="${guideId}">${esc(guide.heading)}</h2>${guide.questions.map(({ question, answer }) => `<h3>${esc(question)}</h3><p>${esc(answer)}</p>`).join('')}${guide.source ? `<a href="${esc(guide.source.url)}">${esc(guide.source.label)}</a>` : ''}</section>`
    : ''
  const poolPhoto = slug === poolSlug ? getServiceBySlug(slug) : null
  const poolImage = poolPhoto
    ? `<img src="${esc(poolPhoto.imageUrl)}" alt="${esc(lang === 'ar' ? 'حمام سباحة مكتمل مع موزاييك وعشب صناعي وحديقة منسقة' : poolPhoto.alt)}" width="960" height="1280" loading="lazy" decoding="async" style="display:block;width:100%;max-width:35rem;height:auto;margin-top:1rem" />`
    : ''
  const root = `<div id="root">${schemaScript}<main style="max-width:50rem;margin:3rem auto;padding:1rem">${languageNav}<h1>${esc(heading)}</h1><p>${esc(description)}</p><p>${esc(quoteHelp)}</p><a href="/contact">${lang === 'ar' ? 'تواصل مع أكتس' : 'Contact ACTS'}</a>${poolImage}${relatedNav}${planningSection}${gallerySection}</main></div>`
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
const { default: en } = await loadSourceData('src/i18n/locales/en.ts')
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
])
const metadataServices = [
  ...mepPages,
  ...specialtyScopePages,
  ['annual-maintenance', 'annualMaintenance'],
  ['pest-control', 'pestControl'],
  ['floor-wall-tiling', 'floorWallTiling'],
]
for (const [slug, translationKey] of metadataServices) {
  const { pageTitle, metaDescription, intro, body } = en.services[translationKey]
  const title = ((mepPages.has(slug) || ['cement-board-partitions', 'office-workstations', 'acoustic-panels', 'parking-sheds', 'fencing-works', 'home-automation', 'underground-armoured-cable', 'signboard-works'].includes(slug)) ? pageTitle.replace(/ — ACTS UAE$/, '') : pageTitle) + ' | ACTS UAE'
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
  if (slug === 'floor-wall-tiling' || slug === 'annual-maintenance' || mepPages.has(slug) || specialtyScopePages.has(slug)) {
    const serviceSchema = {
      '@context': 'https://schema.org', '@type': 'Service',
      name: (mepPages.has(slug) || specialtyScopePages.has(slug)) ? en.services[translationKey].name : pageTitle, description: metaDescription, url: canonical,
      provider: { '@type': 'Organization', name: 'ACTS', url: domain + '/' },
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
      ? `<h2>What we do</h2><ul>${en.services[translationKey].workTypes.map((item) => `<li>${esc(item)}</li>`).join('')}</ul><nav aria-label="Related services"><ul>${slug === 'air-conditioning' ? '<li><a href="/services/hvac">HVAC systems</a></li>' : ''}<li><a href="/services/mechanical-works">Mechanical works</a></li><li><a href="/services/annual-maintenance">Annual maintenance</a></li></ul></nav>`
      : annualScope || specialtyScope
    const heading = (mepPages.has(slug) || specialtyScopePages.has(slug)) ? en.services[translationKey].name : pageTitle
    const fallback = `<div id="root"><script type="application/ld+json">${JSON.stringify(serviceSchema).replace(/</g, '\\u003c')}</script><main style="max-width:50rem;margin:3rem auto;padding:1rem"><h1>${esc(heading)}</h1><p>${esc(intro)}</p><p>${esc(body)}</p><a href="/contact">Contact ACTS</a>${serviceScope}</main></div>`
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
