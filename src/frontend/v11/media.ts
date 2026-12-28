/**
 * Beelden van de V11-pagina's: de sfeerbeelden uit het ontwerp (src/media/v11) en de foto's van de bevestigde
 * projecten uit het bestaande src/projects.json, zodat een project maar op één plaats beschreven staat.
 */
import media from "../../data/v11-media.json" with { type: "json" };
import { developments } from "../project-shared";

export type Photo = { town: string; key: string; part: string; src: string };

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
