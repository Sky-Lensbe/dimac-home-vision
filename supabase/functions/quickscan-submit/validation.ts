import { isEmail, isPositiveInteger, isRecord, trimmedText } from "../_shared/validation.ts";
import type { Answers } from "../_shared/quickscan/engine.ts";

export function validateQuickscan(value: unknown) {
  const invalid = (field?: string) => ({
    success: false,
    fields: field ? { [field]: ["Ongeldige waarde."] } : {},
  } as const);
  if (!isRecord(value)) return invalid();
  const firstName = trimmedText(value.firstName, 1, 80);
  const lastName = trimmedText(value.lastName, 1, 80);
  const email = trimmedText(value.email, 1, 255);
  const municipality = trimmedText(value.municipality, 2, 100);
  const phone = value.phone === undefined ? undefined : trimmedText(value.phone, 0, 30);
  if (firstName === null) return invalid("firstName");
  if (lastName === null) return invalid("lastName");
  if (email === null || !isEmail(email)) return invalid("email");
  if (municipality === null) return invalid("municipality");
  if (phone === null || (phone !== undefined && !/^[0-9+()./\s-]*$/.test(phone))) return invalid("phone");
  if (value.website !== undefined && value.website !== "") return invalid("website");
  if (typeof value.marketingConsent !== "boolean") return invalid("marketingConsent");
  if (!isPositiveInteger(value.startedAt)) return invalid("startedAt");
  if (value.questionVersion !== undefined && (typeof value.questionVersion !== "string" || value.questionVersion.length > 40)) return invalid("questionVersion");
  if (!isRecord(value.answers)) return invalid("answers");
  const entries: [string, string | string[]][] = [];
  for (const [key, answer] of Object.entries(value.answers)) {
    if (typeof answer === "string") {
      if (answer.length > 40) return invalid("answers");
    } else if (!Array.isArray(answer) || answer.length > 12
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
