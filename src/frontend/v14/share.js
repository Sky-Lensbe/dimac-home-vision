/** Gedeeld door de statische HTML en de navigatie. Gebruik de echte WebP-URL, ook als een foto voor meer dan één dienst past. */
import catalog from "../../data/renovaties.json" with { type: "json" };
import projects from "../../projects.json" with { type: "json" };
import { pics } from "./media.js";

const images = new Map([
  ["", pics.reno], ["keuze", pics.reno], ["renoveren", pics.living], ["woningscan", pics.scan],
  ["quickscan", pics.report13], ["verhaal", pics["diest-woonruimte-2"]], ["contact", pics["schaffen-woonruimte"]],
  ["projecten", pics["schulen-gevel-3"]], ["pakket-woningscan", pics["35"]], ["pakket-woningscan-plus", pics.tech13],
  ["voorwaarden", pics.stage3],
  ["pakketten", pics.report13], ["intake", pics.stage3],
]);
for (const category of catalog.categories) {
  images.set(category.slug, pics[category.image]);
  for (const service of category.services) images.set(service.slug, pics[service.image]);
}
// Toon een eigen projectfoto als een dienst en de bovenliggende pagina hetzelfde beeld gebruiken.
images.set("totaalrenovaties", pics["schulen-woonruimte"]);
images.set("totaalrenovatie-woning", pics["paal-keuken"]);
images.set("interieur", pics["schulen-keuken-2"]);
images.set("keukenrenovatie", pics["diest-keuken"]);
images.set("technieken", pics.tech13);
images.set("laadpalen", pics.charge13);
for (const project of projects) images.set("project-" + project.slug, project.cover);
export function imageOf(key) { return images.get(key) || pics.reno; }
