import { COMPANY } from "./constants";
import { assertSendsToBackend } from "./environment";
export type RequestType = "contact" | "renovation" | "woningscan";
export async function submitRequest(body: Record<string, unknown>) {
  // Buiten dimac.be wordt niets verzonden: staging en voorvertoningen delen de echte databank en maildienst.
  assertSendsToBackend();
  const { supabase } = await import("../integrations/supabase/client");
  const { data, error } = await supabase.functions.invoke("contact-submit", { body });
  if (error || data?.ok !== true || data?.saved !== true) throw new Error(`Uw aanvraag kon niet worden bevestigd. Probeer later opnieuw of mail ${COMPANY.email}.`);
  return data as { ok: true; saved: true; ownerStatus?: string; confirmationStatus?: string; duplicate?: boolean };
}
