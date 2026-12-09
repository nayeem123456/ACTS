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
const { villaPaths, villaSlug } = await loadSourceData('src/config/villaLocale.ts')
const { dubaiServiceSeo } = await loadSourceData('src/data/dubaiServiceSeo.ts')

function esc(value) {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char])
}

function replace(html, pattern, replacement) {
  if (!pattern.test(html)) throw new Error(`Cannot locate service HTML template element: ${pattern}`)
  return html.replace(pattern, () => replacement)
}

const localeRoutes = Object.entries(villaPaths).map(([lang, path]) => ({ lang, path, slug: villaSlug }))
const englishPriorityRoutes = ['landscaping', 'swimming-pool-construction'].map((slug) => ({
  lang: 'en', path: `/services/${slug}`, slug,
}))

for (const { lang, path, slug } of [...localeRoutes, ...englishPriorityRoutes]) {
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
  const languageNav = isVilla ? `<nav aria-label="${lang === 'ar' ? 'اللغة' : 'Language'}"><a data-villa-switch href="${villaPaths[other]}" hreflang="${other}" lang="${other}">${other === 'ar' ? 'العربية' : 'English'}</a></nav>` : ''
  const relatedNav = isVilla ? '' : `<nav aria-label="Related services"><ul>${[...englishPriorityRoutes, ...localeRoutes.filter((entry) => entry.lang === 'en')]
    .filter((entry) => entry.path !== path)
    .map((entry) => `<li><a href="${esc(entry.path)}">${esc(dubaiServiceSeo[entry.slug].en.heading)}</a></li>`).join('')}</ul></nav>`
  const root = `<div id="root">${schemaScript}<main style="max-width:50rem;margin:3rem auto;padding:1rem">${languageNav}<h1>${esc(heading)}</h1><p>${esc(description)}</p><p>${esc(quoteHelp)}</p><a href="/contact">${lang === 'ar' ? 'تواصل مع أكتس' : 'Contact ACTS'}</a>${relatedNav}</main></div>`
  const alternates = isVilla ? Object.entries(villaPaths).map(([language, localePath]) => `<link rel="alternate" hreflang="${language}" href="${esc(domain + localePath)}" data-acts-locale-alternate="true" />`).join('') : ''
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
