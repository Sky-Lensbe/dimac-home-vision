import { isEmail, isPositiveInteger, isRecord, trimmedText } from "../_shared/validation.ts";
import { QUESTION_VERSION, type Answers } from "../_shared/quickscan/engine.ts";
import { QUESTION_VERSION_237 } from "../_shared/quickscan/v237/questions237.ts";
import { LEGACY_QUESTION_VERSION } from "./responses.ts";

export function validateQuickscan(value: unknown) {
  const invalid = (field?: string) => ({
    success: false,
    fields: field ? { [field]: ["Ongeldige waarde."] } : {},
  } as const);
  if (!isRecord(value)) return invalid();
  const next = value.questionVersion === QUESTION_VERSION_237;
  if (!next && value.questionVersion !== undefined && value.questionVersion !== QUESTION_VERSION && value.questionVersion !== LEGACY_QUESTION_VERSION) return invalid("questionVersion");
  const firstName = trimmedText(value.firstName, 1, 80);
  // De oudere formulieren vragen nog een achternaam. De nieuwe versie bewaart zonder achternaam
  // een lege tekst in de bestaande NOT NULL-kolom, nooit een naam afgeleid van het e-mailadres.
  const lastName = next && value.lastName === undefined ? "" : trimmedText(value.lastName, next ? 0 : 1, 80);
  const email = trimmedText(value.email, 1, 255);
  const municipality = trimmedText(value.municipality, 2, 100);
  const phone = value.phone === undefined ? undefined : trimmedText(value.phone, 0, 30);
  if (firstName === null) return invalid("firstName");
  if (lastName === null) return invalid("lastName");
  if (email === null || !isEmail(email)) return invalid("email");
  // municipality blijft het API-veld voor de locatie. Vanaf 2.3.7 is dit de woningpostcode.
  if (municipality === null || (next && !/^[1-9][0-9]{3}$/.test(municipality))) return invalid("municipality");
  if (phone === null || (phone !== undefined && !/^[0-9+()./\s-]*$/.test(phone))) return invalid("phone");
  if (value.website !== undefined && value.website !== "") return invalid("website");
  if (typeof value.marketingConsent !== "boolean") return invalid("marketingConsent");
  if (!isPositiveInteger(value.startedAt)) return invalid("startedAt");
  if (!isRecord(value.answers)) return invalid("answers");
  const entries: [string, string | string[]][] = [];
  for (const [key, answer] of Object.entries(value.answers)) {
    if (typeof answer === "string") {
      if (answer.length > 40) return invalid("answers");
    // 2.3.7: de planvraag heeft meer dan twaalf keuzes; de limiet per vraag bewaakt de versieadapter (submit237.ts).
    } else if (!Array.isArray(answer) || answer.length > (next ? 40 : 12)
      || !answer.every((item: unknown): item is string => typeof item === "string" && item.length <= 40)) {
      return invalid("answers");
    }
    entries.push([key, answer]);
  }
  const answers: Answers = Object.fromEntries(entries);
  return {
    success: true,
    data: {
      firstName, lastName, email, municipality, phone, answers,
      marketingConsent: value.marketingConsent, website: value.website, startedAt: value.startedAt,
      questionVersion: value.questionVersion as string | undefined,
    },
  } as const;
}
