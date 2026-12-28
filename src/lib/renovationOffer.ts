/**
 * Offerteaanvraag van de V11-renovatiepagina's. De bezoeker kiest één of meer werkzaamheden; die reizen mee in de
 * bestaande, toegelaten velden van de aanvraagverwerking (type "renovation"), zodat de server en de databank
 * ongewijzigd blijven. Niets wordt ingekort: wat niet past, wordt met een duidelijke melding geweigerd.
 */
export const OTHER_WORK = "anders";
export const OTHER_WORK_LABEL = "Andere werkzaamheden";
export const WORKS_LABEL = "Gewenste werkzaamheden:";
export const DESCRIPTION_LABEL = "Omschrijving:";
const FIELD_LIMIT = 200, EMAIL_LIMIT = 255, MESSAGE_LIMIT = 4000;

export type OfferInput = { name: unknown; phone: unknown; email: unknown; postcode: unknown; town: unknown; description: unknown; works: readonly unknown[] };
export type OfferRequest = { type: "renovation"; name: string; email: string; phone: string; location: string; renovationType: string; message: string };
export type OfferResult = { ok: true; request: OfferRequest } | { ok: false; field: keyof OfferInput; error: string };

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

/** allowed: slug → titel van elke dienst die op de site bestaat. Een onbekende waarde wordt nooit doorgestuurd. */
export function composeOfferRequest(input: OfferInput, allowed: ReadonlyMap<string, string>): OfferResult {
  const name = text(input.name), phone = text(input.phone), email = text(input.email), postcode = text(input.postcode), town = text(input.town), description = text(input.description);
  if (!name || name.length > FIELD_LIMIT) return { ok: false, field: "name", error: "Vul uw voor- en achternaam in." };
  if (phone.replace(/\D/g, "").length < 7 || phone.length > FIELD_LIMIT) return { ok: false, field: "phone", error: "Vul een geldig telefoonnummer in." };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > EMAIL_LIMIT) return { ok: false, field: "email", error: "Vul een geldig e-mailadres in." };
  if (!/^[1-9][0-9]{3}$/.test(postcode)) return { ok: false, field: "postcode", error: "Vul een postcode van vier cijfers in." };
  const location = `${postcode} ${town}`;
  if (!town || location.length > FIELD_LIMIT) return { ok: false, field: "town", error: "Vul uw gemeente in." };
  const titles: string[] = [];
  for (const work of new Set(input.works)) {
    const title = work === OTHER_WORK ? OTHER_WORK_LABEL : typeof work === "string" ? allowed.get(work) : undefined;
    if (!title) return { ok: false, field: "works", error: "Deze keuze is niet meer beschikbaar. Kies de werkzaamheden opnieuw." };
    titles.push(title);
  }
  if (!titles.length) return { ok: false, field: "works", error: "Kies minstens één werk." };
  const joined = titles.join(", ");
  const renovationType = joined.length <= FIELD_LIMIT ? joined : `${titles[0]} en ${titles.length - 1} andere werkzaamheden`;
  const message = `${WORKS_LABEL}\n${titles.map((title) => `- ${title}`).join("\n")}${description ? `\n\n${DESCRIPTION_LABEL}\n${description}` : ""}`;
  if (renovationType.length > FIELD_LIMIT || message.length > MESSAGE_LIMIT) {
    return { ok: false, field: "description", error: `Uw omschrijving en de gekozen werkzaamheden zijn samen te lang (maximaal ${MESSAGE_LIMIT} tekens). Kort de omschrijving in; er is niets verzonden.` };
  }
  return { ok: true, request: { type: "renovation", name, email, phone, location, renovationType, message } };
}
