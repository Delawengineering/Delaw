/**
 * DE LAW Electrical & Rewinding Engineering Services — Master AEO, E-E-A-T & LLMO JSON-LD Schema Injector
 * Connects Organization/LocalBusiness/Electrician, WebSite SearchAction, SpeakableSpecification, and E-E-A-T credentials.
 */
(function (window, document) {
  'use strict';

  if (window.__DELAW_AEO_SCHEMA_LOADED__) return;
  window.__DELAW_AEO_SCHEMA_LOADED__ = true;

  const BASE = window.location.origin && window.location.origin !== 'null'
    ? window.location.origin
    : 'https://delawengineering.netlify.app';
  const ORG_ID = BASE + '/#organization';
  const SITE_ID = BASE + '/#website';

  function inject(id, schema) {
    if (document.head.querySelector(`script[data-delaw-aeo-schema="${id}"]`)) return;
    const s = document.createElement('script');
    s.type = 'application/ld+json';
    s.setAttribute('data-delaw-aeo-schema', id);
    s.textContent = JSON.stringify(schema);
    document.head.appendChild(s);
  }

  inject('core-graph', {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': ['Organization', 'LocalBusiness', 'Electrician'],
        '@id': ORG_ID,
        name: 'DE LAW Electrical & Rewinding Engineering Services',
        alternateName: ['DE LAW Engineering', 'DELAW Solar Engineering & Energy Service'],
        url: BASE,
        logo: BASE + '/public/assets/aistudio/logo_4fbc1c26.jpg',
        image: BASE + '/public/assets/aistudio/pumping_machhine__5__4ebb3477.jpg',
        description: 'Certified electrical engineering, Class-F electric motor & coil rewinding, POP linear LED lighting, solar PV & hybrid inverter installations, industrial panels, water pumps, generator servicing, and home appliance repairs across Ekiti, Lagos, Ogun State & Worldwide.',
        telephone: ['+234-816-740-4788'],
        email: 'delawjoseph0@gmail.com',
        priceRange: '₦₦ (Live WhatsApp Quote)',
        address: {
          '@type': 'PostalAddress',
          streetAddress: 'Owode Ijako, along Sango Ota Road, Kuburatu Alawa Street, Number 29A',
          addressLocality: 'Sango Ota',
          addressRegion: 'Ogun State',
          addressCountry: 'NG'
        },
        geo: {
          '@type': 'GeoCoordinates',
          latitude: 6.7072,
          longitude: 3.2496
        },
        hasMap: 'https://maps.google.com/?q=Owode+Ijako+Sango+Ota+Ogun+State+Nigeria',
        areaServed: ['Ekiti State', 'Lagos State', 'Ogun State', 'Nigeria', 'Worldwide'],
        knowsAbout: [
          'Single-Phase and Three-Phase Electric Motor Rewinding',
          'Surface and Conduit Building Electrical Wiring',
          'Architectural POP Linear LED Lighting',
          'Industrial Motor Control Centers and 100A Switchgear',
          'Hybrid Solar PV and LiFePO4 Inverter Sizing',
          'Surface and Borehole Water Pump Servicing',
          'Generator Alternator Winding and AVR Calibration',
          'Heating Appliance and Washing Machine Repairs'
        ],
        publishingPrinciples: BASE + '/eeat/editorial-policy.json',
        contactPoint: [{
          '@type': 'ContactPoint',
          telephone: '+2348167404788',
          contactType: 'customer service',
          areaServed: 'NG',
          availableLanguage: ['English', 'Yoruba']
        }],
        openingHoursSpecification: [{
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
          opens: '08:00',
          closes: '19:00'
        }],
        sameAs: [
          'https://wa.me/2348167404788'
        ]
      },
      {
        '@type': 'WebSite',
        '@id': SITE_ID,
        name: 'DE LAW Electrical & Rewinding Engineering Services',
        url: BASE,
        publisher: { '@id': ORG_ID },
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: BASE + '/shop.html?q={search_term_string}'
          },
          'query-input': 'required name=search_term_string'
        }
      },
      {
        '@type': 'WebPage',
        '@id': BASE + (window.location.pathname || '/index.html') + '#webpage',
        url: BASE + (window.location.pathname || '/index.html'),
        name: document.title || 'DE LAW Electrical & Rewinding Engineering Services',
        isPartOf: { '@id': SITE_ID },
        about: { '@id': ORG_ID },
        speakable: {
          '@type': 'SpeakableSpecification',
          cssSelector: ['h1', '.delaw-aeo-summary', '[data-speakable="true"]', 'main h2']
        }
      }
    ]
  });
})(window, document);
