/* global process */

import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Buffer } from 'node:buffer'
import ts from 'typescript'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const domain = (process.env.VITE_SITE_DOMAIN || 'https://aftabchandiotecnicalservices.ae').replace(/\/+$/, '')
const servicesSource = readFileSync(resolve(root, 'src/data/services.ts'), 'utf8')
const serviceSlugs = [...servicesSource.matchAll(/slug:\s*'([^']+)'/g)].map((match) => match[1])
const localization = readFileSync(resolve(root, 'src/config/villaLocale.ts'), 'utf8')
const { outputText } = ts.transpileModule(localization, { compilerOptions: { module: ts.ModuleKind.ESNext } })
const { localizedServiceRoutes } = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`)
const routes = ['/', '/about', '/services', ...serviceSlugs.map((slug) => `/services/${slug}`), '/projects', '/contact', ...localizedServiceRoutes.map(({ paths }) => paths.ar)]
const uniqueRoutes = [...new Set(routes)]
if (uniqueRoutes.length !== routes.length) throw new Error('Duplicate routes in sitemap generation')
const lastmod = new Date().toISOString().slice(0, 10)
const alternates = new Map()
for (const { paths } of localizedServiceRoutes) {
  alternates.set(paths.en, paths)
  alternates.set(paths.ar, paths)
}

const urlEntries = uniqueRoutes
  .map((route) => {
    const pair = alternates.get(route)
    const links = pair
      ? `\n    <xhtml:link rel="alternate" hreflang="en" href="${domain}${pair.en}"/>\n    <xhtml:link rel="alternate" hreflang="ar" href="${domain}${pair.ar}"/>\n    <xhtml:link rel="alternate" hreflang="x-default" href="${domain}${pair.en}"/>`
      : ''
    return `  <url>\n    <loc>${domain}${route === '/' ? '/' : route}</loc>\n    <lastmod>${lastmod}</lastmod>${links}\n  </url>`
  })
  .join('\n')

writeFileSync(
  resolve(root, 'public/sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urlEntries}\n</urlset>\n`,
)

writeFileSync(
  resolve(root, 'public/robots.txt'),
  `User-agent: *\nAllow: /\n\nSitemap: ${domain}/sitemap.xml\n`,
)
