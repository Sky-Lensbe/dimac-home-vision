import { supabase } from "../integrations/supabase/client";
import { COMPANY } from "./constants";
export type RequestType = "contact" | "renovation" | "woningscan";
export async function submitRequest(body: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke("contact-submit", { body });
  if (error || !data?.ok) throw new Error(`Uw aanvraag kon niet worden bevestigd. Probeer later opnieuw of mail ${COMPANY.email}.`);
  return data as { ok: true; saved: true; ownerStatus?: string; confirmationStatus?: string; duplicate?: boolean };
}
