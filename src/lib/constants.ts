import manifest from "../manifest.json" with { type: "json" };
import { BRAND, brandAssetUrl } from "../../supabase/functions/_shared/brand/assets.js";

declare const process: {
  env: {
    DIMAC_SITE_URL?: string;
    DIMAC_ALLOW_INDEXING?: string;
    SUPABASE_URL?: string;
    SUPABASE_PUBLISHABLE_KEY?: string;
  };
};

/**
 * Centrale siteconfiguratie.
 *
 * De basis-URL is configureerbaar via de environment variable DIMAC_SITE_URL.
 * Zolang die niet gezet is, gebruiken wij het officiële domein dimac.be.
 * Gebruik hier nooit een preview-URL.
 */
const rawBase = process.env.DIMAC_SITE_URL || manifest.siteUrl;

/** Basis-URL zonder trailing slash. */
export const SITE_URL = String(rawBase).replace(/\/+$/, "");

/** Maakt van een pad een absolute URL zonder trailing slash (behalve de root). */
export function absoluteUrl(path = "/"): string {
  if (/^https?:\/\//i.test(path)) return path;
  const clean = "/" + String(path).replace(/^\/+/, "").replace(/\/+$/, "");
  return clean === "/" ? `${SITE_URL}/` : `${SITE_URL}${clean}`;
}

/**
 * Uitsluitend bevestigde bedrijfsgegevens.
 * Voeg hier pas velden toe wanneer Dimac de gegevens effectief aanlevert
 * (telefoon, adres, btw-nummer, erkenningen, socialemediaprofielen).
 */
export const COMPANY = {
  ...manifest.company,
  url: SITE_URL,
  displayDomain: new URL(manifest.siteUrl).host,
  /** Stabiele identiteit voor structured data, één entiteit voor de hele site. */
  id: `${SITE_URL}/#organisatie`,
  logo: brandAssetUrl(BRAND.web),
  image: absoluteUrl(manifest.image),
} as const;

/**
 * Indexering staat uit tot de livegang expliciet bevestigd is.
 * Zet DIMAC_ALLOW_INDEXING=true bij publicatie op het definitieve domein.
 */
export const ALLOW_INDEXING = process.env.DIMAC_ALLOW_INDEXING === "true";

export const SUPABASE_URL = process.env.SUPABASE_URL;
export const SUPABASE_PUBLISHABLE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY;

/** Werkgebied: vanuit Diest, in de provincies Limburg en Vlaams-Brabant. */
export const AREA_SERVED = manifest.areasServed.map((name) =>
  ({ "@type": "AdministrativeArea", name, containedInPlace: { "@type": "Country", name: manifest.company.country } }),
);

export const DEFAULT_OG_IMAGE = COMPANY.image;

/** Structured data voor de onderneming. Wordt op elke pagina hergebruikt via @id. */
export function organizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": COMPANY.id,
    name: COMPANY.name,
    legalName: COMPANY.legalName,
    telephone: COMPANY.phone,
    vatID: COMPANY.vatNumber,
    address: { "@type": "PostalAddress", streetAddress: COMPANY.street, postalCode: COMPANY.postalCode, addressLocality: COMPANY.city, addressCountry: COMPANY.countryCode },
    description: manifest.description,
    url: `${SITE_URL}/`,
    logo: COMPANY.logo,
    image: COMPANY.image,
    email: COMPANY.email,
    areaServed: AREA_SERVED,
  };
}

/** WebSite schema, één keer per site op de homepage. */
export function websiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: COMPANY.name,
    url: `${SITE_URL}/`,
    inLanguage: "nl-BE",
    publisher: { "@id": COMPANY.id },
  };
}

export interface Crumb {

  label: string;
  to?: string;
}

/** BreadcrumbList structured data op basis van zichtbare breadcrumbs. */
export function breadcrumbSchema(crumbs: Crumb[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.label,
      ...(c.to ? { item: absoluteUrl(c.to) } : {}),
    })),
  };
}

/** FAQPage schema. Gebruik dit uitsluitend voor vragen die zichtbaar op de pagina staan. */
export function faqSchema(items: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((it) => ({
      "@type": "Question",
      name: it.q,
      acceptedAnswer: { "@type": "Answer", text: it.a },
    })),
  };
}
