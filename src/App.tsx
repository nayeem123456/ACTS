import { useEffect, useLayoutEffect } from 'react'
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { Layout } from './components/layout/Layout'
import { Home } from './pages/Home'
import { About } from './pages/About'
import { Services } from './pages/Services'
import { ServiceDetail } from './pages/ServiceDetail'
import { Projects } from './pages/Projects'
import { Contact } from './pages/Contact'
import { NotFound } from './pages/NotFound'
import { ScrollRevealManager } from './components/ui/ScrollRevealManager'
import i18n, { getPreferredLanguage } from './i18n'
import { villaLanguageForPath, villaPaths, villaSlug } from './config/villaLocale'

// Automatically scroll to top on route change
function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return null
}

function RouteLanguage() {
  const { pathname } = useLocation()

  useLayoutEffect(() => {
    const language = villaLanguageForPath(pathname) ?? getPreferredLanguage()
    if (i18n.language !== language) void i18n.changeLanguage(language)
  }, [pathname])

  return null
}

export default function App() {
  return (
    <BrowserRouter>
      <RouteLanguage />
      <ScrollToTop />
      <ScrollRevealManager />
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/services" element={<Services />} />
          <Route caseSensitive path={villaPaths.ar} element={<ServiceDetail pilotSlug={villaSlug} />} />
          <Route caseSensitive path="/services/:slug" element={<ServiceDetail />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}
