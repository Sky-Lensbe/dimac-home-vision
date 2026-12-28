/**
 * Onderdelen die de V11-renovatiepagina's en de V11-woningscan delen: cijfers, scrollverhaal, voettekst,
 * en de overgang vanaf het keuzescherm. De scrollbewegingen staan in motion.ts en laden na het eerste beeld.
 */
import { COMPANY } from "../../lib/constants";
import { html } from "../shared";
import { V11Element, brandBall, handoff, label, paths, reduced, two } from "./core";
import { pic } from "./media";

/** Beeld onder de vouw: laadt uitgesteld. */
export const photo = (key: string, alt = "", cls = "") => html`<img class=${cls} src=${pic(key)} alt=${alt} draggable="false" loading="lazy" decoding="async" />`;
/** Het eerste zichtbare beeld van een pagina laadt meteen. */
export const firstPhoto = (key: string, alt = "") => html`<img src=${pic(key)} alt=${alt} draggable="false" fetchpriority="high" decoding="async" />`;
export const action = (id: string, title: unknown, cls = "thin") => html`<button class=${cls} data-to=${id}>${title}</button>`;
export const rows = (items: readonly (readonly [string, string])[], first = false) =>
  items.map(([question, text], i) => html`<details ?open=${!i && first}><summary>${question}</summary><p>${text}</p></details>`);

export const facts = () => html`<div class="facts" id="ervaring" role="region" aria-label="DIMAC in cijfers">
 <div><strong><small>Sinds</small> 2003</strong><span>renoveren we eigen panden</span></div>
 <div><strong><small>Sinds</small> 2013</strong><span>renoveren we voor klanten</span></div>
 <div><strong aria-label="Meer dan 100" data-total>+100</strong><span>renovaties uitgevoerd</span></div>
 <div><strong>${COMPANY.city}</strong><span>Onze uitvalsbasis voor Limburg en Vlaams-Brabant</span></div></div>`;

const renovationSteps: [string, string][] = [
  ["Kennismaking", "We luisteren naar uw plannen en bespreken welke ruimtes of werken u wilt aanpakken."],
  ["Vrijblijvend plaatsbezoek", "We bekijken de woning, bespreken uw budget en geven meteen een eerste technisch advies."],
  ["Gratis offerte", "We zetten de afgesproken werken en hun kosten op een rij. Zo ziet u wat inbegrepen is en wat u zelf voorziet."],
  ["Voorbereiding", "We stemmen de materialen en de planning af. U kiest zelf uw leverancier. Hebt u nog niemand op het oog? We kunnen u enkele betrouwbare partijen aanraden. Ontwerp en 3D-beelden zijn op aanvraag tegen meerprijs."],
  ["Uitvoering", "Wij coördineren de vakmensen, volgen het werk op en bespreken de voortgang persoonlijk met u."],
  ["Oplevering en nazorg", "We overlopen het resultaat samen en spreken af hoe we eventuele resterende punten aanpakken. Ook nadien blijven we bereikbaar."],
];
const scanSteps: [string, string][] = [
  ["Uw vragen", "Wat wilt u weten vóór u koopt of renoveert? Verzamel de plannen, het EPC en beschikbare verslagen. We bespreken waar u vooral op wilt letten."],
  ["De rondgang", "We bekijken de zichtbare delen van de woning, binnen en buiten. We wijzen de aandachtspunten aan en bespreken wat verder onderzoek vraagt."],
  ["Het rapport", "U ontvangt een digitaal overzicht van onze vaststellingen en de prioriteiten voor uw renovatie. Bij Woningscan Plus krijgt u ook fotodocumentatie."],
];

/** Scrollverhaal: het beeld links volgt het hoofdstuk dat rechts in beeld komt. */
export function story(scan: boolean, cta: unknown) {
  const list = scan ? scanSteps : renovationSteps;
  const images = scan ? ["schaffen-gevel", "schulen-woonruimte", "schulen-keuken-2"] : ["living", "schaffen-gevel", "6", "7", "8", "reno"];
  return html`<section class="wrap story10 sand" id="aanpak">
 <div>${label(scan ? "De Woningscan ter plaatse" : "Onze aanpak")}<h2>${scan ? html`Van plaatsbezoek <em>tot rapport.</em>` : html`Zo verloopt <em>uw renovatie.</em>`}</h2></div>
 <div class="storyGrid"><div class="still10"><div class="storyImages">${images.map((key, i) => photo(key, "", i === 0 ? "here10" : ""))}
 <span><b>01</b> / ${two(list.length)}</span></div></div>
 <div class="storyRows">${list.map(([name, text], i) => html`<div class="chapter10${i === 0 ? " now10" : ""}"><span>${two(i + 1)}</span><div><h3>${name}</h3><p>${text}</p></div></div>`)}
 <div class="ctas">${cta}</div></div>
 </div></section>`;
}

/** Voettekst van het ontwerp; de wettelijke links en de projecten blijven bereikbaar op deze host. */
export function footer(navigation: unknown) {
  return html`<footer><div><div class="footlogo">${brandBall("DIMAC – terug naar keuze")}</div><p>Vastgoed ontwikkelen. Expertise delen. Waarde creëren.</p></div>
  <div><a href=${paths.renovations}>Renovaties</a>${navigation}<a href=${paths.projects}>Projecten</a><a href=${paths.contact}>Contact</a></div>
  <div><strong>${COMPANY.legalName}</strong><p>${COMPANY.street}<br>${COMPANY.postalCode} ${COMPANY.city}</p><a href=${COMPANY.phoneHref}>${COMPANY.phone}</a><a href="mailto:${COMPANY.email}">${COMPANY.email}</a></div>
  <div class="footbase"><span>© DIMAC · ${COMPANY.vatNumber}</span><a href=${paths.privacy}>Privacy</a><a href=${paths.terms}>Algemene voorwaarden</a><a href=${paths.cookies}>Cookies</a><a href=${paths.home}>Terug naar keuze</a></div></footer>`;
}

/** Het gekozen beeld van het keuzescherm vloeit uit over de nieuwe pagina (".docking" in het ontwerp). */
export function dockFromChoice(el: V11Element, side: "reno" | "scan", signal: AbortSignal) {
  const choice = handoff.choice;
  handoff.choice = undefined;
  if (!choice || choice.side !== side || reduced.matches || performance.now() - choice.when > 5000) return;
  const body = el.page;
  const gate = document.createElement("div");
  gate.id = "keuze";
  gate.inert = true;
  const half = document.createElement("div");
  half.className = `half ${side} active`;
  const scene = document.createElement("div");
  scene.className = "scene";
  const image = new Image();
  image.src = pic(side);
  image.alt = "";
  scene.append(image);
  half.append(scene);
  gate.append(half);
  body.prepend(gate);
  body.classList.add("docking");
  el.lockScroll("docking", true);
  const end = () => {
    clearTimeout(timer);
    gate.remove();
    body.classList.remove("docking");
    el.lockScroll("docking", false);
  };
  const timer = window.setTimeout(end, 660);
  signal.addEventListener("abort", end, { once: true });
}
