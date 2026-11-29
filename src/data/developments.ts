/**
 * Bevestigde projecten van Dimac, zonder eigendomsvermelding.
 *
 * Voeg hier uitsluitend projecten toe die Dimac effectief bevestigd heeft.
 * Zolang de lijst leeg is, toont de site geen projectkaarten maar een
 * uitleg over de ontwikkelingsaanpak. Status alleen invullen indien feitelijk juist.
 */

export type DevelopmentStatus = "In ontwikkeling" | "Gerealiseerd" | "Te koop";
export type DevelopmentType = "Nieuwbouw" | "Transformatie" | "Grondige renovatie";

export type Development = {
  slug: string;
  name: string;
  location: string;
  type?: DevelopmentType;
  status?: DevelopmentStatus;
  gallery?: { src: string; alt: string }[];
  video?: string;
  summary?: string;
  originalSituation?: string;
  vision?: string;
  interventions?: string[];
  result?: string;
} & ({ cover: string; coverAlt: string } | { cover?: never; coverAlt?: never });

export const developments: Development[] = [
  {
    slug: "diest",
    name: "Project Diest",
    location: "Diest",
    cover: "/assets/diest-woonruimte.jpg",
    coverAlt: "Woonruimte van de vrijstaande woning in Diest",
    gallery: [
      { src: "/assets/diest-woonruimte-2.jpg", alt: "Tweede zicht op de woonruimte in Diest" },
      { src: "/assets/diest-keuken.jpg", alt: "Keuken van de vrijstaande woning in Diest" },
    ],
  },
  {
    slug: "herk-de-stad",
    name: "Project Herk-de-Stad",
    location: "Herk-de-Stad",
    cover: "/assets/herk-de-stad-gevel.jpg",
    coverAlt: "Gevel van het project in Herk-de-Stad",
    gallery: [
      { src: "/assets/herk-de-stad-badkamer.jpg", alt: "Badkamer van het project in Herk-de-Stad" },
    ],
  },
  {
    slug: "paal",
    name: "Project Paal",
    location: "Paal",
    cover: "/assets/paal-gevel.jpg",
    coverAlt: "Gevel van het project in Paal",
    gallery: [
      { src: "/assets/paal-badkamer.jpg", alt: "Badkamer van het project in Paal" },
      { src: "/assets/paal-badkamer-2.jpg", alt: "Tweede zicht op de badkamer in Paal" },
      { src: "/assets/paal-keuken.jpg", alt: "Keuken van het project in Paal" },
      { src: "/assets/paal-terras.jpg", alt: "Overdekt terras van het project in Paal" },
      { src: "/assets/paal-terras-2.jpg", alt: "Tweede zicht op het overdekte terras in Paal" },
    ],
  },
  {
    slug: "schaffen",
    name: "Project Schaffen",
    location: "Schaffen",
    cover: "/assets/schaffen-gevel.jpg",
    coverAlt: "Gevel van het project in Schaffen",
    gallery: [
      { src: "/assets/schaffen-badkamer.jpg", alt: "Badkamer van het project in Schaffen" },
      { src: "/assets/schaffen-woonruimte.jpg", alt: "Woonruimte van het project in Schaffen" },
      { src: "/assets/schaffen-trap.jpg", alt: "Traphal van het project in Schaffen" },
    ],
  },
  {
    slug: "schulen",
    name: "Project Schulen",
    location: "Schulen",
    cover: "/assets/schulen-gevel.jpg",
    coverAlt: "Vooraanzicht van het project in Schulen",
    gallery: [
      { src: "/assets/schulen-woonruimte.jpg", alt: "Woonruimte van het project in Schulen" },
      { src: "/assets/schulen-badkamer.jpg", alt: "Badkamer van het project in Schulen" },
      { src: "/assets/schulen-badkamer-2.jpg", alt: "Tweede zicht op de badkamer in Schulen" },
      { src: "/assets/schulen-keuken.jpg", alt: "Keuken van het project in Schulen" },
      { src: "/assets/schulen-keuken-2.jpg", alt: "Tweede zicht op de keuken in Schulen" },
      { src: "/assets/schulen-trap.jpg", alt: "Traphal van het project in Schulen" },
      { src: "/assets/schulen-gevel-2.jpg", alt: "Tweede zicht op de gevel in Schulen" },
      { src: "/assets/schulen-gevel-3.jpg", alt: "Derde zicht op de gevel in Schulen" },
    ],
  },
];

export function getDevelopment(slug?: string) {
  return developments.find((d) => d.slug === slug);
}
