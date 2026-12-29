/**
 * Verzending van een ingevulde Quickscan naar de bestaande serverfunctie. De server controleert en berekent altijd
 * opnieuw en bewaart het rapport; deze module geeft alleen de werkelijke uitkomst door, nooit een verzonnen succes.
 */
import { SAFETY_ERROR_CODE } from "../../supabase/functions/_shared/quickscan/safety239";
import { assertSendsToBackend } from "./environment";
import { rateLimitMessage } from "./rateLimitMessage";

export type QuickscanLead = {
  firstName: string; lastName?: string; email: string; municipality: string; phone?: string;
  answers: Record<string, string | string[]>; marketingConsent: boolean; startedAt: number; questionVersion: string; website?: string;
};
export type QuickscanOutcome =
  | { ok: true; report: Record<string, any>; deliveryStatus: string }
  | { ok: false; reason: "safety" }
  | { ok: false; reason: "error"; message: string };

type Invoke = (name: string, options: { body: Record<string, unknown> }) => Promise<{ data: any; error: unknown }>;
import { SUPABASE_URL } from "./constants";
const expected = "qs-questions-2.3.7; qs-report-2.4.1";
export async function serverReady141(request: typeof fetch = fetch) {
  try {
    const response = await request(SUPABASE_URL + "/functions/v1/quickscan-submit", {
      method: "OPTIONS", signal: AbortSignal.timeout(8000), cache: "no-store",
    });
    return response.ok && response.headers.get("X-Dimac-Quickscan") === expected;
  } catch { return false; }
}
const GENERIC = "Er ging iets mis. Probeer het later opnieuw.";

export async function submitQuickscan(lead: QuickscanLead, invoke?: Invoke, current = () => true): Promise<QuickscanOutcome> {
  if (!invoke) {
    // Buiten dimac.be wordt niets verzonden: staging en voorvertoningen delen de echte databank en maildienst.
    assertSendsToBackend();
    if (lead.questionVersion === "qs-questions-2.3.7" && !await serverReady141()) {
      return { ok:false, reason:"error", message:"De nieuwe rapportversie is nog niet bereikbaar. Uw antwoorden blijven in dit tabblad. Probeer straks opnieuw." };
    }
    const { supabase } = await import("../integrations/supabase/client");
    invoke = (name, options) => supabase.functions.invoke(name, options);
  }
  let data: any, error: unknown;
  try {
    if (!current()) return {ok:false, reason:"error", message:"Controleer de gewijzigde antwoorden opnieuw."};
    ({ data, error } = await invoke("quickscan-submit", { body: { ...lead, website: lead.website ?? "" } }));
  } catch {
    return { ok: false, reason: "error", message: "Er kon geen verbinding gemaakt worden. Controleer uw internetverbinding en probeer opnieuw." };
  }
  if (error) {
    const response = (error as { context?: Response }).context;
    const body = response && typeof response.json === "function" ? await response.json().catch(() => ({})) : {};
    if (response?.status === 409 && body?.code === SAFETY_ERROR_CODE) return { ok: false, reason: "safety" };
    if (response?.status === 429) return { ok: false, reason: "error", message: rateLimitMessage(body?.retryAt) };
    return { ok: false, reason: "error", message: typeof body?.error === "string" ? body.error : GENERIC };
  }
  if (data?.ok !== true || !data.report?.meta?.reportNumber ||
    (lead.questionVersion === "qs-questions-2.3.7" && data.report.reportVersion !== "qs-report-2.4.1")) return { ok: false, reason: "error", message: typeof data?.error === "string" ? data.error : GENERIC };
  return { ok: true, report: data.report, deliveryStatus: data.deliveryStatus ?? "unconfirmed" };
}

export function deliveryMessage(status: string): string {
  return status === "delivered" ? "E-mailaflevering is bevestigd."
    : status === "accepted" ? "De maildienst heeft het bericht met uw PDF aanvaard; aflevering in uw mailbox is niet bevestigd. Controleer ook uw spammap."
    : status === "failed" ? "E-mailverzending is mislukt. Uw rapport is bewaard; u kunt de PDF hier downloaden."
    : status === "niet_geconfigureerd" ? "E-mail is niet geconfigureerd voor deze aanvraag. Uw rapport is bewaard; u kunt de PDF hier downloaden."
    : "E-mailaflevering kon niet worden bevestigd. Uw rapport is bewaard; u kunt de PDF hier downloaden.";
}
