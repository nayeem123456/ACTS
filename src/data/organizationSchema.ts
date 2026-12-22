type OrganizationIdentity = {
  companyName: string
  companyFullName: string
  phone: string
}

export function buildOrganizationProvider(domain: string, identity: OrganizationIdentity) {
  const base = domain.replace(/\/+$/, '')
  return {
    '@type': 'Organization',
    '@id': `${base}/about#organization`,
    name: identity.companyFullName,
    alternateName: identity.companyName,
    url: `${base}/`,
  }
}

export function buildOrganizationSchema(domain: string, identity: OrganizationIdentity) {
  return {
    '@context': 'https://schema.org',
    ...buildOrganizationProvider(domain, identity),
    telephone: identity.phone,
  }
}
