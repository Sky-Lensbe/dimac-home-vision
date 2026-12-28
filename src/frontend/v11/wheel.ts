/**
 * Projectenwiel van het V11-ontwerp (opbouw); het gedrag en de fotoviewer staan in wheel-behaviour.ts. De albums komen uit de bevestigde projecten (src/projects.json);
 * de volgorde en de omslagfoto volgen de dienst die de bezoeker bekijkt.
 */
import { html } from "../shared";
import { arrow, label, left, rise, two } from "./core";
import { photos, type Photo } from "./media";
import { photo } from "./site";

export type Album = { town: string; cover: Photo; list: Photo[] };

export function buildAlbums(selection?: string): Album[] {
  const home = ["Schaffen", "Paal", "Diest", "Herk-de-Stad", "Schulen"];
  const orders: Record<string, string[]> = {
    badkamer: ["Schaffen", "Herk-de-Stad", "Schulen", "Diest", "Paal"],
    keuken: ["Schulen", "Paal", "Schaffen", "Herk-de-Stad", "Diest"],
    binnen: ["Schulen", "Diest", "Herk-de-Stad", "Paal", "Schaffen"],
    buiten: ["Paal", "Schaffen", "Diest", "Herk-de-Stad", "Schulen"],
    gevel: ["Schaffen", "Schulen", "Diest", "Herk-de-Stad", "Paal"],
  };
  const focusParts: Record<string, string[]> = { badkamer: ["badkamer"], keuken: ["keuken", "woonruimte"], binnen: ["woonruimte", "keuken", "badkamer"], buiten: ["terras", "gevel"], gevel: ["gevel"] };
  const defaults: Record<string, string> = { Schaffen: "gevel", Paal: "badkamer-2", Diest: "keuken", "Herk-de-Stad": "badkamer", Schulen: "woonruimte" };
  const towns = [...new Set(photos.map((item) => item.town))];
  const preferred = (selection && orders[selection]) || home;
  // Een project dat later aan het manifest wordt toegevoegd, sluit achteraan aan.
  const order = [...preferred.filter((town) => towns.includes(town)), ...towns.filter((town) => !preferred.includes(town))];
  return order.map((town) => {
    const list = photos.filter((item) => item.town === town);
    const wanted = [...((selection && focusParts[selection]) || []), defaults[town]];
    if (town === "Paal" && selection === "badkamer") wanted.unshift("badkamer-2");
    const cover = wanted.map((part) => list.find((item) => item.part === part)).find(Boolean) ?? list[0];
    return { town, cover, list: [cover, ...list.filter((item) => item !== cover)] };
  });
}

export function gallery(albums: Album[]) {
  if (!albums.length) return "";
  return html`<section class="gallery" id="realisaties" aria-roledescription="carrousel" aria-label="Realisaties van DIMAC">
 <div class="wheelHead"><div>${label("Realisaties")}<h2>Onze projecten <em>in beeld.</em></h2></div>
 <button class="thin" id="seeAll">Alle ${photos.length} foto’s bekijken ${rise}</button></div>
 <div class="wheel">${albums.map(({ town, cover, list }, i) => html`<button class="frame8" data-slide=${i} aria-label="Project in ${town}, ${list.length} foto’s" tabindex="-1">${photo(cover.key)}
 <span class="caption8"><span class="places8"><small>${list.length} foto’s</small><strong>${town}</strong></span><span class="circle">${rise}</span></span><span class="side8">${town}</span></button>`)}</div>
 <div class="wheelFoot"><button class="circle" aria-label="Vorig project" data-spin="-1">${left}</button>
 <div class="gauge8"><span class="counter8" aria-hidden="true">01</span><div class="dial8">${albums.map((album, i) => html`<button aria-label="Toon ${album.town}" title=${album.town} data-dot=${i}></button>`)}</div><span aria-hidden="true">${two(albums.length)}</span></div>
 <button class="circle" aria-label="Volgend project" data-spin="1">${arrow}</button></div>
 <span class="sr" id="status8" aria-live="polite" aria-atomic="true"></span>
 </section>`;
}
