type ServiceSeoCopy = {
  heading: string
  description: string
  quoteHelp: string
}

export const dubaiServiceSeo: Record<string, { en: ServiceSeoCopy; ar: ServiceSeoCopy }> = {
  'villa-renovation-refurbishment': {
    en: {
      heading: 'Villa Renovation in Dubai',
      description: 'ACTS handles villa renovation and refurbishment in Dubai, including tiling, joinery, and coordination of electrical and plumbing work.',
      quoteHelp: 'For a quote, share your Dubai location, the rooms you want to renovate, and any changes to finishes or layout. If the scope is unclear, ask about a site visit.',
    },
    ar: {
      heading: 'تجديد الفلل في دبي',
      description: 'تقدّم أكتس خدمات تجديد الفلل وإعادة تأهيلها في دبي، بما يشمل أعمال البلاط والنجارة وتنسيق الأعمال الكهربائية وأعمال السباكة.',
      quoteHelp: 'لطلب عرض سعر، أرسل موقع الفيلا في دبي والغرف التي ترغب في تجديدها والتغييرات المطلوبة في التشطيبات أو توزيع المساحات. استفسر عن زيارة ميدانية إذا لم يتضح نطاق العمل.',
    },
  },
  landscaping: {
    en: {
      heading: 'Landscaping in Dubai',
      description: 'ACTS provides landscaping in Dubai, including garden paving, artificial turf, irrigation, and outdoor lighting.',
      quoteHelp: 'For a quote, share your location, approximate garden size, and what you want to change, such as paving, irrigation, or lighting.',
    },
    ar: {
      heading: 'تنسيق الحدائق في دبي',
      description: 'تقدّم أكتس خدمات تنسيق الحدائق في دبي، بما يشمل رصف الممرات وتركيب العشب الصناعي وأنظمة الري والإضاءة الخارجية.',
      quoteHelp: 'لطلب عرض سعر، أرسل موقع العقار والمساحة التقريبية للحديقة والتغييرات المطلوبة، مثل الرصف أو الري أو الإضاءة.',
    },
  },
  'swimming-pool-construction': {
    en: {
      heading: 'Swimming Pool Construction in Dubai',
      description: 'ACTS builds swimming pools in Dubai, including concrete pool shells, mosaic finishes, filtration, and underwater lighting.',
      quoteHelp: 'For a quote, share your location, approximate pool size, and whether you are planning a new pool or refurbishing an existing one.',
    },
    ar: {
      heading: 'إنشاء مسابح في دبي',
      description: 'تتولى أكتس إنشاء المسابح في دبي، بما يشمل الهياكل الخرسانية وتشطيبات الفسيفساء وأنظمة الترشيح والإضاءة تحت الماء.',
      quoteHelp: 'لطلب عرض سعر، أرسل موقع العقار وأبعاد المسبح التقريبية، واذكر ما إذا كنت تخطط لإنشاء مسبح جديد أو تجديد مسبح قائم.',
    },
  },
}

// A single example described in the existing public ACTS project gallery.
export const villaGalleryExample = {
  path: '/projects',
  en: {
    heading: 'A villa exterior renovation in Dubai',
    description: 'The ACTS project gallery shows a Dubai villa exterior with marble tiling, stone cladding, and a landscaped garden.',
    linkLabel: 'See the villa in the ACTS project gallery',
  },
  ar: {
    heading: 'تجديد الواجهة الخارجية لفيلا في دبي',
    description: 'يعرض معرض مشاريع أكتس الواجهة الخارجية لفيلا في دبي مع تبليط رخامي وكسوة حجرية وحديقة منسّقة.',
    linkLabel: 'شاهد الفيلا في معرض مشاريع أكتس',
  },
} as const
