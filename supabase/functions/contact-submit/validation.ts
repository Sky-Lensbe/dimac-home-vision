import { isEmail, isPositiveInteger, isRecord, trimmedText } from "../_shared/validation.ts";

const optionalTextFields = [
  "phone", "subject", "location", "address", "timing", "budget", "start", "scope", "approach", "renovationType",
] as const;
const allowedFields = new Set([
  "id", "type", "name", "email", "message", "packageId", "drone", "situation", "reportRef", "website", "startedAt",
  ...optionalTextFields,
]);

export function validateContact(value: unknown) {
  if (!isRecord(value) || Object.keys(value).some((key) => !allowedFields.has(key))) return { success: false } as const;
  const { id, type, packageId, drone, situation, reportRef, website, startedAt } = value;
  const name = trimmedText(value.name, 1, 200);
  const email = trimmedText(value.email, 1, 255);
  if (typeof id !== "string" || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)
    || (type !== "contact" && type !== "renovation" && type !== "woningscan")
    || name === null || email === null || !isEmail(email)
    || website !== "" || !isPositiveInteger(startedAt)
    || (packageId !== undefined && packageId !== "woningscan" && packageId !== "woningscan-plus")
    || (drone !== undefined && typeof drone !== "boolean")
    || (situation !== undefined && situation !== null && situation !== "kopen" && situation !== "renoveren")
    || (reportRef !== undefined && reportRef !== null && (typeof reportRef !== "string" || !/^QS-\d{8}-[A-Z0-9]{8}$/.test(reportRef)))) {
    return { success: false } as const;
  }
  const optional: Partial<Record<(typeof optionalTextFields)[number], string>> = {};
  for (const key of optionalTextFields) {
    if (value[key] === undefined) continue;
    const text = trimmedText(value[key], 0, 200);
    if (text === null) return { success: false } as const;
    optional[key] = text;
  }
  const message = value.message === undefined ? undefined : trimmedText(value.message, 0, 4000);
  if (message === null || (type === "contact" && !message)
    || (type === "woningscan" && (!packageId || !optional.address))
    || (type === "renovation" && (!optional.renovationType || !optional.location))) return { success: false } as const;
  return {
    success: true,
    data: { id, type, name, email, ...optional, message, packageId, drone, situation, reportRef, website, startedAt },
  } as const;
}
