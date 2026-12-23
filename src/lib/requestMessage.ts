/**
 * "Andere documenten" on the paid Woningscan request: the visitor lists documents that are available (no upload).
 * The text travels inside the existing `message` field, clearly labelled, so the stored request and the notification
 * keep one explanation and the server contract does not change. Nothing is cut off: when both texts together exceed
 * the existing limit, the request is refused with a plain message instead of being shortened.
 */
import { PHYSICAL_PRODUCTS } from "../data/woningscan";

export const MESSAGE_LIMIT = 4000;
export const OTHER_DOCUMENTS_LIMIT = 1000;
export const OTHER_DOCUMENTS_LABEL = "Andere beschikbare documenten:";
export const TOO_LONG_MESSAGE = `Uw toelichting en de andere documenten zijn samen te lang (maximaal ${MESSAGE_LIMIT} tekens). Kort een van beide in; er is niets verzonden.`;

/** Only the paid on-site packages (Woningscan and Woningscan Plus) offer the field. */
export const offersOtherDocuments = (type: string, packageId: unknown) => type === "woningscan" && PHYSICAL_PRODUCTS.some((product) => product.id === packageId);

export function composeRequestMessage(message: unknown, otherDocuments: unknown): { ok: true; message: string } | { ok: false; error: string } {
  const text = typeof message === "string" ? message.trim() : "";
  const documents = typeof otherDocuments === "string" ? otherDocuments.trim() : "";
  if (!documents) return { ok: true, message: text };
  const combined = `${text ? `${text}\n\n` : ""}${OTHER_DOCUMENTS_LABEL}\n${documents}`;
  return documents.length > OTHER_DOCUMENTS_LIMIT || combined.length > MESSAGE_LIMIT ? { ok: false, error: TOO_LONG_MESSAGE } : { ok: true, message: combined };
}
