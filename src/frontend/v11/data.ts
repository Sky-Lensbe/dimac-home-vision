/**
 * Gegevens van de V11-renovatiepagina's. De zes categorieën en 38 diensten staan in src/data/renovaties.json
 * (ook gebruikt door de build voor de echte adressen), de projectfoto's komen uit het bestaande src/projects.json.
 */
import catalog from "../../data/renovaties.json" with { type: "json" };
import media from "../../data/v11-media.json" with { type: "json" };
import { developments } from "../project-shared";

export type Service = { slug: string; title: string; image: string; text: string; group: number };
export type Category = { slug: string; name: string; image: string; intro: string; services: { slug: string; title: string; image: string; text: string }[] };
export type ServiceDetail = {
  title: string; section: string; second: string; tag: string; related: string[];
  items: [string, string][]; note: [string, string]; faq: [string, string][];
};
export type Photo = { town: string; key: string; part: string; src: string };

export const categories: Category[] = catalog.categories;
export const work: Service[] = categories.flatMap((category, group) => category.services.map((service) => ({ ...service, group })));
export const groupOf = (group: number) => work.filter((service) => service.group === group);
export const BATHROOM = "badkamerrenovatie";

/** Elke foto van een bevestigd project, in de volgorde van het projectenmanifest. */
export const photos: Photo[] = developments.flatMap((project) =>
  [project.cover, ...(project.gallery ?? []).map((image) => image.src)].filter((src): src is string => Boolean(src)).map((src) => {
    const key = src.slice(src.lastIndexOf("/") + 1).replace(/\.[a-z]+$/, "");
    return { town: project.location, key, part: key.startsWith(`${project.slug}-`) ? key.slice(project.slug.length + 1) : key, src };
  }));

const mediaMap: Record<string, string> = media;
/** Adres van een beeld uit het ontwerp: een sfeerbeeld of een bestaande projectfoto. */
export function pic(key: string): string {
  const src = mediaMap[key] ?? photos.find((photo) => photo.key === key)?.src;
  if (!src) throw new Error(`V11: onbekend beeld "${key}".`);
  return src;
}

export function currentRoute(pathname = location.pathname) {
  const [, base, slug] = pathname.replace(/\/+$/, "").split("/");
  const service = base === "renovaties" && slug ? work.find((item) => item.slug === slug) : undefined;
  const group = service ? service.group : base === "renovaties" && slug ? categories.findIndex((category) => category.slug === slug) : -1;
  return { service, group };
}

let details: Promise<Record<string, ServiceDetail>> | undefined;
/** De uitgewerkte teksten per dienst laden pas op een dienstpagina. */
export function loadServiceDetail(slug: string) {
  details ??= import("./service-pages.json").then((module) => module.default as unknown as Record<string, ServiceDetail>);
  return details.then((all) => all[slug]);
}
