/**
 * Adressen van de V14.1-site. Het ontwerp werkt met korte sleutels per scherm; deze module vertaalt elke sleutel
 * naar een echt, afzonderlijk indexeerbaar adres en terug. De build (één HTML-bestand per adres), de site zelf
 * en de tests lezen dezelfde lijst, zodat een link nooit naar een adres zonder pagina wijst.
 * Zonder browserafhankelijkheden: ook de build in Node laadt dit bestand.
 */
import catalog from "../../data/renovaties.json" with { type: "json" };
import projects from "../../projects.json" with { type: "json" };

/** Fysieke pakketten; de prijzen staan alleen in de catalogus (supabase/functions/_shared/quickscan/catalog.ts). */
export const PACKAGE_IDS = ["woningscan", "woningscan-plus"];
export const NOT_FOUND = "niet-gevonden";
export const normalPath = (pathname) => String(pathname || "/").replace(/\/+$/, "") || "/";
/** Ankers uit oude links die in V14.1 een andere naam hebben. */
export const LEGACY_FRAGMENTS = { pakketten: "meer", aanvraag: "meer", vergelijking: "meer" };

/**
 * De adressenlijst voor een bepaalde set diensten en projecten. De site gebruikt de bestanden uit de bundel;
 * de build geeft de bestanden van de map waarin hij bouwt, zodat een HTML-bestand altijd bij die gegevens hoort.
 */
export function createPaths(catalog, projects) {
  const categories = catalog.categories;
  const services = categories.flatMap((category, group) => category.services.map((service) => ({ ...service, group })));
  const projectSlugs = projects.map((project) => project.slug);

  const FIXED = {
    "": "/", keuze: "/", renoveren: "/renovaties", woningscan: "/woningscan", quickscan: "/woningscan/quickscan",
    verhaal: "/over", contact: "/contact", privacy: "/privacy", voorwaarden: "/algemene-voorwaarden", cookies: "/cookies",
    projecten: "/projecten",
    // Schermen die in het ontwerp een sprong binnen een pagina zijn.
    pakketten: "/woningscan#meer", intake: "/renovaties/totaalrenovaties#offerte",
  };
  const FROM_PATH = {
    "/": "", "/renovaties": "renoveren", "/woningscan": "woningscan", "/woningscan/quickscan": "quickscan",
    "/over": "verhaal", "/contact": "contact", "/privacy": "privacy", "/algemene-voorwaarden": "voorwaarden", "/cookies": "cookies",
    "/projecten": "projecten",
    // Bestaand adres van vóór V14.1: blijft geldig en toont de categorie Totaalrenovaties.
    "/totaalrenovaties": "totaalrenovaties",
  };
  const renovationKeys = new Set([...categories.map((category) => category.slug), ...services.map((service) => service.slug)]);


  /** Adres van een scherm. Onbekende sleutels wijzen naar de startpagina, nooit naar een andere host. */
  function hrefOf(key) {
    key = String(key ?? "");
    if (Object.hasOwn(FIXED, key)) return FIXED[key];
    if (renovationKeys.has(key)) return `/renovaties/${key}`;
    if (key.startsWith("project-") && projectSlugs.includes(key.slice(8))) return `/projecten/${key.slice(8)}`;
    if (key.startsWith("pakket-") && PACKAGE_IDS.includes(key.slice(7))) return `/woningscan/aanvraag?pakket=${key.slice(7)}`;
    return "/";
  }

  /** Scherm van een adres; NOT_FOUND wanneer er geen pagina voor bestaat. */
  function keyOf(pathname, search = "") {
    const path = normalPath(pathname);
    const params = new URLSearchParams(search);
    const pakket = params.get("pakket");
    if (path === "/woningscan/aanvraag") return `pakket-${PACKAGE_IDS.includes(pakket) ? pakket : PACKAGE_IDS[0]}`;
    // Links uit eerder verzonden rapporten en e-mails: /woningscan?pakket=… opent de aanvraag van dat pakket.
    if (path === "/woningscan" && PACKAGE_IDS.includes(pakket)) return `pakket-${pakket}`;
    if (Object.hasOwn(FROM_PATH, path)) return FROM_PATH[path];
    const [, base, slug, rest] = path.split("/");
    if (rest === undefined && base === "renovaties" && renovationKeys.has(slug)) return slug;
    if (rest === undefined && base === "projecten" && projectSlugs.includes(slug)) return `project-${slug}`;
    return NOT_FOUND;
  }


  const DEFAULT_DESCRIPTION = "DIMAC in Diest helpt u bij renovatieplannen en vragen over de staat van uw woning.";
  const FIXED_META = {
    "": ["DIMAC — Renoveren of een woningscan?", "Wilt u renoveren of inzicht in een woning? DIMAC renoveert woningen in Limburg en Vlaams-Brabant en brengt met de Woningscan in kaart hoe een woning ervoor staat.", "start"],
    renoveren: ["Renovaties in Limburg en Vlaams-Brabant | DIMAC", "Van een nieuwe badkamer tot een volledige verbouwing in Limburg en Vlaams-Brabant. Eén aanspreekpunt voor uw plannen, de uitvoering en de laatste afwerking.", "renovaties"],
    woningscan: ["Woningscan & Quickscan | DIMAC", "Ontdek welke 13 onderdelen DIMAC tijdens een plaatsbezoek bekijkt en vergelijk de gratis Quickscan met een Woningscan ter plaatse.", "woningscan"],
    quickscan: ["Gratis Quickscan | DIMAC", "Ontdek gratis welke onderdelen van uw woning aandacht verdienen.", "quickscan"],
    verhaal: ["Ons verhaal | DIMAC", "Van de eerste eigen panden in Diest tot renovaties en technisch advies voor klanten.", "verhaal"],
    contact: ["Contact | DIMAC", "Stel uw vraag over renovaties of een Woningscan aan het team in Diest.", "contact"],
    projecten: ["Onze projecten | DIMAC", "Bekijk de renovaties van DIMAC in Diest en omstreken.", "projecten"],
    privacy: ["Privacyverklaring | DIMAC", "Hoe DIMAC uw gegevens verwerkt bij een websitebezoek, Quickscan of aanvraag en hoe u uw privacyrechten uitoefent.", "privacy"],
    voorwaarden: ["Algemene voorwaarden | DIMAC", "Voor de Quickscan, Woningscan en Woningscan Plus van DIMAC.", "voorwaarden"],
    cookies: ["Cookiebeleid | DIMAC", "Lees welke cookies DIMAC gebruikt, hoe lang uw keuze geldt en hoe u statistische cookies weigert of uw toestemming intrekt.", "cookies"],
    [NOT_FOUND]: ["Pagina niet gevonden | DIMAC", "De gevraagde pagina werd niet gevonden.", "start"],
  };
  const PACKAGE_META = {
    woningscan: ["Woningscan aanvragen | DIMAC", "Vraag een Woningscan ter plaatse aan. Een aanvraag is nog geen afspraak; u betaalt niets online.", "pakket-woningscan"],
    "woningscan-plus": ["Woningscan Plus aanvragen | DIMAC", "Vraag een Woningscan Plus ter plaatse aan. Een aanvraag is nog geen afspraak; u betaalt niets online.", "pakket-woningscan-plus"],
  };

  /** Titel, beschrijving en deelbeeld van een scherm; dezelfde gegevens voor de build en voor de site. */
  function pageMeta(key) {
    const fixed = FIXED_META[key === "keuze" ? "" : key];
    let title, description, share;
    if (fixed) [title, description, share] = fixed;
    else if (key.startsWith("pakket-") && PACKAGE_META[key.slice(7)]) [title, description, share] = PACKAGE_META[key.slice(7)];
    else if (key.startsWith("project-")) {
      const project = projects.find((item) => item.slug === key.slice(8));
      if (project) [title, description, share] = [`${project.name} | DIMAC`, project.summary ?? "Bekijk de realisatie en fotogalerij van dit renovatieproject van DIMAC.", `project-${project.slug}`];
    } else {
      const category = categories.find((item) => item.slug === key);
      const service = services.find((item) => item.slug === key);
      if (category) [title, description, share] = [`${category.name} | DIMAC`, category.intro, `categorie-${category.slug}`];
      else if (service) [title, description, share] = [`${service.title} | DIMAC`, service.text, `dienst-${service.slug}`];
    }
    if (!title) return pageMeta(NOT_FOUND);
    return { title, description: description || DEFAULT_DESCRIPTION, image: `/og/${share}.jpg` };
  }

  /** Elk adres waarvoor de build een HTML-bestand schrijft. `canonical` wijkt alleen af bij een tweede adres voor dezelfde inhoud. */
  function sitePages() {
    const page = (url, key, extra = {}) => ({ url, key, ...pageMeta(key), ...extra });
    return [
      page("/", ""),
      page("/renovaties", "renoveren"),
      ...categories.map((category) => page(`/renovaties/${category.slug}`, category.slug)),
      ...services.map((service) => page(`/renovaties/${service.slug}`, service.slug)),
      page("/totaalrenovaties", "totaalrenovaties", { canonical: "/renovaties/totaalrenovaties" }),
      page("/projecten", "projecten", { canonical: "/renovaties" }),
      ...projectSlugs.map((slug) => page(`/projecten/${slug}`, `project-${slug}`)),
      page("/woningscan", "woningscan"),
      page("/woningscan/quickscan", "quickscan"),
      page("/woningscan/aanvraag", "pakket-woningscan", { noindex: true }),
      page("/over", "verhaal"),
      page("/contact", "contact"),
      page("/privacy", "privacy"),
      page("/algemene-voorwaarden", "voorwaarden"),
      page("/cookies", "cookies"),
    ];
  }
  return { categories, services, projectSlugs, hrefOf, keyOf, pageMeta, sitePages };
}

const site = createPaths(catalog, projects);
export const { categories, services, projectSlugs, hrefOf, keyOf, pageMeta, sitePages } = site;
