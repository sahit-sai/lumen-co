export interface BreadcrumbItem {
  name: string;
  item: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface SeoConfig {
  title: string;
  description: string;
  canonicalPath: string; // e.g. "/services/gen-ai-ads/"
  keywords?: string[];
  ogImage?: string;
  type?: "website" | "article";
  publishedTime?: string;
  author?: string;
  faqs?: FaqItem[];
  breadcrumbs?: BreadcrumbItem[];
  serviceSchema?: {
    serviceType: string;
    name: string;
    description: string;
  };
  customSchema?: Record<string, unknown>[];
  /** Country codes for Service schema areaServed. Defaults to the agency's core markets. */
  areaServed?: string[];
  /** og:locale for the page, e.g. "en_IN", "en_US", "en_GB", "en_AE". Defaults to en_IN. */
  locale?: string;
  /** Adds hreflang alternates for the market hub pages (India, US, UK, UAE). */
  marketAlternates?: boolean;
}

/** Primary markets served, used in schema areaServed. */
export const MARKETS = ["IN", "US", "GB", "AE"];

/**
 * Market hub pages. Each is an English page written for one country, so they are
 * linked to each other with hreflang so Google shows the right one per country.
 */
export const MARKET_HUBS: Array<{ hreflang: string; path: string }> = [
  { hreflang: "en-IN", path: "/" },
  { hreflang: "en-US", path: "/us/" },
  { hreflang: "en-GB", path: "/uk/" },
  { hreflang: "en-AE", path: "/dubai/" },
  { hreflang: "x-default", path: "/" },
];

/**
 * The live production domain. www.lumenandco.in is the domain attached to the Vercel
 * project. lumenandco.com does not serve this site, so never point canonicals,
 * the sitemap or schema there.
 */
export const SITE_URL = "https://www.lumenandco.in";
export const BRAND_NAME = "Lumen & Co";
export const BRAND_COLOR = "#EF4D23";
export const DEFAULT_OG_IMAGE = `${SITE_URL}/lumen-and-co-logo.png`;

/**
 * Builds the TanStack Router head object containing meta tags, canonical link,
 * Open Graph, Twitter cards, and structured JSON-LD schemas.
 */
export function buildSeoMeta(config: SeoConfig) {
  // Normalize canonical path: ensure starting slash and trailing slash
  let cleanPath = config.canonicalPath.startsWith("/")
    ? config.canonicalPath
    : `/${config.canonicalPath}`;
  if (cleanPath !== "/" && !cleanPath.endsWith("/")) {
    cleanPath = `${cleanPath}/`;
  }
  const canonicalUrl = `${SITE_URL}${cleanPath === "/" ? "/" : cleanPath}`;
  const ogImageUrl = config.ogImage
    ? config.ogImage.startsWith("http")
      ? config.ogImage
      : `${SITE_URL}${config.ogImage}`
    : DEFAULT_OG_IMAGE;

  const meta: Array<Record<string, string>> = [
    { title: config.title },
    { name: "description", content: config.description },
    { name: "robots", content: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" },
    { name: "theme-color", content: BRAND_COLOR },
    { property: "og:site_name", content: BRAND_NAME },
    { property: "og:type", content: config.type || "website" },
    { property: "og:title", content: config.title },
    { property: "og:description", content: config.description },
    { property: "og:url", content: canonicalUrl },
    { property: "og:image", content: ogImageUrl },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:locale", content: config.locale || "en_IN" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: config.title },
    { name: "twitter:description", content: config.description },
    { name: "twitter:image", content: ogImageUrl },
  ];

  if (config.keywords && config.keywords.length > 0) {
    meta.push({ name: "keywords", content: config.keywords.join(", ") });
  }

  if (config.publishedTime) {
    meta.push({ property: "article:published_time", content: config.publishedTime });
  }
  if (config.author) {
    meta.push({ property: "article:author", content: config.author });
  }

  const links: Array<Record<string, string>> = [{ rel: "canonical", href: canonicalUrl }];

  if (config.marketAlternates) {
    for (const hub of MARKET_HUBS) {
      links.push({ rel: "alternate", hrefLang: hub.hreflang, href: `${SITE_URL}${hub.path}` });
    }
  }

  // Assemble JSON-LD schemas
  const scripts: Array<{ type: string; children: string }> = [];

  // 1. Service schema if applicable
  if (config.serviceSchema) {
    scripts.push({
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Service",
        "serviceType": config.serviceSchema.serviceType,
        "name": config.serviceSchema.name,
        "provider": { "@id": `${SITE_URL}/#org` },
        "areaServed": (config.areaServed || MARKETS).map((c) => ({ "@type": "Country", "name": c })),
        "url": canonicalUrl,
        "description": config.serviceSchema.description,
      }),
    });
  }

  // 2. FAQPage schema if applicable
  if (config.faqs && config.faqs.length > 0) {
    scripts.push({
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": config.faqs.map((faq) => ({
          "@type": "Question",
          "name": faq.question,
          "acceptedAnswer": {
            "@type": "Answer",
            "text": faq.answer,
          },
        })),
      }),
    });
  }

  // 3. BreadcrumbList schema if applicable
  if (config.breadcrumbs && config.breadcrumbs.length > 0) {
    scripts.push({
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": config.breadcrumbs.map((b, idx) => ({
          "@type": "ListItem",
          "position": idx + 1,
          "name": b.name,
          "item": b.item.startsWith("http") ? b.item : `${SITE_URL}${b.item.endsWith("/") || b.item.includes("#") ? b.item : b.item + "/"}`,
        })),
      }),
    });
  }

  // 4. Custom schemas
  if (config.customSchema && config.customSchema.length > 0) {
    for (const schema of config.customSchema) {
      scripts.push({
        type: "application/ld+json",
        children: JSON.stringify(schema),
      });
    }
  }

  return {
    meta,
    links,
    scripts,
  };
}

/**
 * Master Organization & ProfessionalService schema for Lumen & Co.
 * Search engines and AI assistants use this as the entity record for the brand,
 * so keep it in step with the Google Business Profile and social profiles.
 */
export const ORGANIZATION_SCHEMA = {
  "@context": "https://schema.org",
  "@type": ["Organization", "ProfessionalService"],
  "@id": `${SITE_URL}/#org`,
  "name": "Lumen & Co",
  "alternateName": ["Lumen and Co", "Lumen & Co Agency", "lumen&co"],
  "url": `${SITE_URL}/`,
  "logo": `${SITE_URL}/lumen-and-co-logo.png`,
  "image": `${SITE_URL}/lumen-and-co-logo.png`,
  "slogan": "Judge us on profit, not on decks.",
  "description":
    "Lumen & Co is a creative, Gen AI-powered digital marketing and AI automation agency headquartered in Visakhapatnam, India. It makes AI video ads, reels, social creatives, Meta and Google ads, SEO, GEO and marketing automation for brands in India, the United States, the United Kingdom and the UAE (Dubai).",
  "founder": {
    "@type": "Person",
    "@id": `${SITE_URL}/about/#founder`,
    "name": "Sahit Sai Pothala",
    "jobTitle": "Founder & Head of Growth",
    "worksFor": { "@id": `${SITE_URL}/#org` },
  },
  "email": "sahitsai6@gmail.com",
  "telephone": "+91-7842410691",
  "address": {
    "@type": "PostalAddress",
    "addressLocality": "Visakhapatnam",
    "addressRegion": "Andhra Pradesh",
    "addressCountry": "IN",
  },
  "contactPoint": [
    {
      "@type": "ContactPoint",
      "contactType": "sales",
      "telephone": "+91-7842410691",
      "email": "sahitsai6@gmail.com",
      "areaServed": MARKETS,
      "availableLanguage": ["English", "Hindi", "Telugu"],
    },
  ],
  "areaServed": [
    { "@type": "Country", "name": "India" },
    { "@type": "Country", "name": "United States" },
    { "@type": "Country", "name": "United Kingdom" },
    { "@type": "Country", "name": "United Arab Emirates" },
    { "@type": "City", "name": "Dubai" },
  ],
  "priceRange": "$$",
  "sameAs": [
    "https://www.instagram.com/lumenandco",
    "https://www.linkedin.com/company/lumenandco",
  ],
  "knowsAbout": [
    "Creative digital marketing",
    "Generative AI marketing",
    "Generative AI advertising",
    "AI video ads",
    "AI marketing automation",
    "AI agents for lead follow-up",
    "Video editing",
    "Social media marketing",
    "Meta ads",
    "Google ads",
    "Search engine optimization",
    "Generative engine optimization",
    "Answer engine optimization",
    "Conversion rate optimization",
    "Med spa marketing",
  ],
  "hasOfferCatalog": {
    "@type": "OfferCatalog",
    "name": "Lumen & Co services",
    "itemListElement": [
      ["Gen AI ads", "/services/gen-ai-ads/"],
      ["AI marketing agency services", "/services/ai-marketing/"],
      ["AI marketing automation", "/services/ai-automation/"],
      ["Video and reels editing", "/services/video-editing/"],
      ["Social media creatives", "/services/creatives/"],
      ["Meta and Google ads", "/services/performance-ads/"],
      ["SEO and GEO", "/services/seo/"],
      ["Analytics and CRO", "/services/analytics-cro/"],
    ].map(([name, path]) => ({
      "@type": "Offer",
      "itemOffered": { "@type": "Service", "name": name, "url": `${SITE_URL}${path}` },
    })),
  },
};

/** WebSite entity, so search engines tie every page to the brand name. */
export const WEBSITE_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${SITE_URL}/#website`,
  "url": `${SITE_URL}/`,
  "name": "Lumen & Co",
  "alternateName": "Lumen and Co",
  "publisher": { "@id": `${SITE_URL}/#org` },
  "inLanguage": "en",
};
