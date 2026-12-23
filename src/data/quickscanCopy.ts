/**
 * Redactionele presentatielaag voor de gratis Quickscan op de pakketpagina (verbeterpunten thema 1).
 * Alleen tekst: prijs, btw, beschikbaarheid en knop blijven uit de centrale catalogus komen, zodat prijzen nooit dubbel bestaan.
 * De catalogus zelf blijft ongewijzigd omdat de actieve serverfuncties haar importeren.
 */
import type { ScanProduct } from "./woningscan";

const QUICKSCAN_COPY = {
  tagline: "Ontdek welke onderdelen van uw woning extra aandacht verdienen.",
  description: "Een gratis online vragenlijst die zich aanpast aan uw antwoorden, met een persoonlijke renovatiebarometer en een rapport.",
  items: [
    "Gratis",
    "Vragen die zich aanpassen aan uw antwoorden, voor een huis of een appartement",
    "Persoonlijke renovatiebarometer",
    "Bouwtechnische en energetische aandachtspunten",
    "Overzicht van informatie die nog ontbreekt",
    "Praktische tips",
    "Digitaal rapport als downloadbare pdf",
  ],
  excludes: ["Raming van het renovatiebudget", "Plaatsbezoek", "Officiële keuring of technische diagnose", "Garantie over de staat van de woning"],
  note: "Voor het rapport vragen we na de vragenlijst uw naam, e-mailadres en gemeente.",
} satisfies Partial<ScanProduct>;

/** Zelfde product, alleen de redactionele velden vervangen. */
export function presentProduct(product: ScanProduct): ScanProduct {
  return product.id === "quickscan" ? { ...product, ...QUICKSCAN_COPY } : product;
}
