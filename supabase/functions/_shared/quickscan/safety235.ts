/**
 * 2.3.5: acute veiligheidsinstructies (SAFE-01 gas/CO, SAFE-02 elektriciteit) op basis van officiële Belgische bronnen.
 * Geen imports: browser, server en PDF lezen dezelfde tekst. De veiligheidsdetectie zelf blijft in engine.ts.
 * Bronnen gecontroleerd op 2026-12-07.
 */
export const ACUTE_SAFETY_IDS = ["SAFE-01", "SAFE-02"] as const;
export type AcuteSafetyId = (typeof ACUTE_SAFETY_IDS)[number];
export const isAcuteSafety = (id: string): id is AcuteSafetyId => (ACUTE_SAFETY_IDS as readonly string[]).includes(id);

export interface SafetyInstruction { id: AcuteSafetyId; title: string; intro: string; steps: { label: string; text: string }[] }

export const SAFETY_SOURCES_235 = [
  { label: "Fluvius – veiligheidsvoorschriften bij gasgeur of gaslek", url: "https://www.fluvius.be/nl/storingen-en-werken/storing-aardgas/veiligheidsvoorschriften-bij-gasgeur" },
  { label: "Antigifcentrum – CO-vergiftiging", url: "https://www.antigifcentrum.be/Toxinfos/co-vergiftiging/" },
];
export const SAFETY_VERIFIED_AT_235 = "2026-12-07";

const INSTRUCTIONS: Record<AcuteSafetyId, SafetyInstruction> = {
  "SAFE-01": {
    id: "SAFE-01",
    title: "Mogelijk gas- of CO-gevaar: breng uzelf eerst in veiligheid",
    intro: "U meldt gaslucht of een CO-alarm. Wij kunnen niet bepalen welke van beide het is; volg daarom de instructie die bij uw situatie past. Niets in dit rapport mag een veilige evacuatie vertragen.",
    steps: [
      { label: "Gaslucht", text: "Maak geen vuur en bedien geen lichtschakelaars, elektrische toestellen of uw gsm in de ruimte. Draai de gasmeterkraan dicht als dat veilig kan, open ramen en deuren, verlaat met uw huisgenoten de woning en bel van buiten en op veilige afstand gratis 0800 65 065 als Fluvius uw netbeheerder is. Bij onmiddellijk gevaar: bel 112." },
      { label: "CO-alarm of vermoeden van CO-vergiftiging", text: "CO is onzichtbaar en geurloos. Ga onmiddellijk naar buiten, naar de frisse lucht, en bel 112. Wacht niet op hoofdpijn, misselijkheid of andere lichamelijke klachten. Ga niet terug naar binnen om iemand te helpen zonder de hulpdiensten." },
    ],
  },
  "SAFE-02": {
    id: "SAFE-02",
    title: "Mogelijk gevaar aan de elektrische installatie",
    intro: "Rook, vonken of brandlucht kunnen wijzen op een gevaarlijke situatie. Niets in dit rapport mag een veilige evacuatie vertragen.",
    steps: [
      { label: "Brand of onmiddellijk gevaar", text: "Verlaat de woning met uw huisgenoten en bel 112." },
      { label: "Zonder onmiddellijk gevaar", text: "Schakel de installatie alleen uit aan de hoofdschakelaar als dat veilig kan, raak beschadigde onderdelen niet aan en voer zelf geen herstellingen uit. Laat de installatie nakijken door een vakbekwaam elektricien." },
    ],
  },
};

export const safetyInstruction235 = (id: AcuteSafetyId): SafetyInstruction => structuredClone(INSTRUCTIONS[id]);
/** Platte tekst voor PDF en mail, zodat de instructie in één blok leesbaar blijft. */
export const safetyText235 = (i: SafetyInstruction) => [i.intro, ...i.steps.map((s) => `${s.label}: ${s.text}`)].join(" ");

const NAMES: Record<AcuteSafetyId, string> = { "SAFE-01": "gas of koolmonoxide (CO)", "SAFE-02": "de elektrische installatie" };
export function acuteConclusion235(ids: AcuteSafetyId[]): string {
  const what = ids.map((id) => NAMES[id]).join(" en ");
  return `U meldt een mogelijk acuut veiligheidsrisico rond ${what}. Volg eerst de veiligheidsinstructies bovenaan dit rapport. Een plaatsbezoek of Woningscan is geen oplossing voor een acute situatie. Pas wanneer de situatie veilig is en door de bevoegde dienst of vakpersoon is nagekeken, zijn de overige aandachtspunten in dit rapport zinvol om verder te bekijken.`;
}
export const ACUTE_ACTION_235 = {
  title: "Breng uzelf eerst in veiligheid",
  text: "U meldt een mogelijk acuut veiligheidsrisico. Volg de veiligheidsinstructies bovenaan dit rapport en contacteer de vermelde hulp- of storingsdienst voordat u andere stappen zet.",
};
export const ACUTE_NEXT_STEP_235 = {
  title: "Eerst uw veiligheid",
  text: "Omdat u een mogelijk acuut veiligheidsrisico meldt, tonen we hier bewust geen product, prijs of aanvraag. Volg eerst de veiligheidsinstructies bovenaan dit rapport. Dit gratis rapport blijft beschikbaar om de overige aandachtspunten later rustig te bekijken.",
};
