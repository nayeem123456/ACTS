type OrganizationIdentity = {
  companyName: string
  companyFullName: string
  phone: string
}

export function buildOrganizationSchema(domain: string, identity: OrganizationIdentity) {
  const base = domain.replace(/\/+$/, '')
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${base}/about#organization`,
    name: identity.companyFullName,
    alternateName: identity.companyName,
    url: `${base}/`,
    telephone: identity.phone,
  }
}
