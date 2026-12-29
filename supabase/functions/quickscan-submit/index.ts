import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";
import { classifySubmission, responsesFor } from "./responses.ts";
import { validateQuickscan } from "./validation.ts";
// Oude sessies blijven versie 2.3.9 ontvangen, ook na de overstap van de vragenlijst.
import { composeReport239 as composeReport } from "../_shared/quickscan/report239.ts";
import { resolveAcuteSafety, SAFETY_ERROR_CODE } from "../_shared/quickscan/safety239.ts";
import { isSubmission237, prepareSubmission237, sameAnswers237 } from "../_shared/quickscan/v237/submit237.ts";
import { MAIL_MODE, mayReceiveReportMail, resolveRecipients } from "../_shared/quickscan/mail-policy.ts";
import { sendReportMail } from "../_shared/quickscan/send-report.ts";
import { sendMail, MAIL_SENDER } from "../_shared/mail.ts";
import { CONFLICT_ERROR, findExisting, persistQuickscan, reportNumberFor, sameSubmission, type QuickscanStore } from "../_shared/quickscan/persist.ts";

const CONSENT_VERSION = "qs-consent-2026.10-1";
const RATE_LIMIT_PER_HOUR = 5;

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

async function sha256(s: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    // De frontend kan de geactiveerde versies controleren zonder inzending of toegang tot de databank.
    return new Response("ok", { headers: {
      ...corsHeaders,
      "Access-Control-Expose-Headers": "X-Dimac-Quickscan, X-Dimac-Pdf",
      "X-Dimac-Pdf": "dimac-5.1",
      "X-Dimac-Quickscan": "qs-questions-2.3.7; qs-report-2.4.1",
    } });
  }
  if (req.method !== "POST") return json({ error: "Methode niet toegestaan" }, 405);

  let raw: unknown;
  try { raw = await req.json(); } catch { return json({ error: "Ongeldige aanvraag" }, 400); }
  const parsed = validateQuickscan(raw);
  if (!parsed.success) return json({ error: "Controleer de ingevulde gegevens.", fields: parsed.fields }, 400);
  const d = parsed.data;

  // Spamwering: honeypot en onrealistisch snelle invulling.
  if (d.website) return json({ error: "Aanvraag geweigerd" }, 400);
  if (Date.now() - d.startedAt < 20_000) return json({ error: "De vragenlijst werd te snel ingevuld. Probeer opnieuw." }, 400);

  const answers = d.answers;
  const safety = resolveAcuteSafety(answers);
  if (safety.blocked) return json({ code: SAFETY_ERROR_CODE, error: safety.status, safety }, 409);
  // 2.3.7: versiegebonden validatie, acute blokkade, volledigheid en rapport 2.4.1, vóór elke opslag of mail.
  const next = isSubmission237(d.questionVersion) ? prepareSubmission237(answers) : null;
  if (next && !next.ok) return json(next.body, next.status);
  const session = next ? { ok: true, questionVersion: next.questionVersion } : classifySubmission(answers, d.startedAt, d.questionVersion);
  if (!session.ok) return json({ error: "Niet alle vragen zijn beantwoord." }, 400);

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const store: QuickscanStore = {
    findReport: (n) => db.from("quickscan_reports").select("report_snapshot").eq("report_number", n).maybeSingle(),
    // Eén atomaire databanktransactie voor lead, antwoorden, rapport en events (zie quickscan_register).
    register: (args) => db.rpc("quickscan_register", args) as never,
  };

  // Server-side herberekening; niets uit de browser wordt vertrouwd.
  const storedFor = async (n: string) => {
    const { data } = await db.from("quickscan_reports").select("delivery_status, quickscan_leads(email)").eq("report_number", n).maybeSingle();
    if (!data) return null;
    const lead = (data as { quickscan_leads?: unknown }).quickscan_leads;
    const owner = Array.isArray(lead) ? lead[0] : lead;
    return { delivery_status: (data as { delivery_status?: string }).delivery_status, email: (owner as { email?: string } | null)?.email };
  };

  const questionVersion = session.questionVersion;
  const report = next ? next.report : { ...composeReport(answers), questionVersion };
  const a = report.answers;
  // 2.3.7: het rapportnummer volgt de werkelijk ingevulde antwoorden, niet alleen het genormaliseerde model.
  const reportNumber = await reportNumberFor(d.email, d.startedAt, next ? next.answers : a);
  const fullName = [d.firstName, d.lastName].filter(Boolean).join(" ");
  // De projectie naar het oudere model is niet uniek. Controleer ook de originele antwoorden
  // bij de eerste zoekactie, bij gelijktijdige inzending en bij een onderbroken registratie.
  const matchesRequest = (saved: unknown, owner: unknown) => {
    if (!sameSubmission(saved, owner, d.email, a)) return false;
    const stored = saved as { v241?: unknown; meta?: { name?: string; municipality?: string } };
    return next
      ? sameAnswers237(saved, next.answers) && stored.meta?.name === fullName && stored.meta.municipality === d.municipality
      : stored.v241 === undefined;
  };
  const deliveryStatus = mayReceiveReportMail(d.email) ? "pending" : "niet_geconfigureerd";

  // Herhaalde indiening: geef het reeds opgeslagen rapport terug, zonder nieuwe records of rate-limitverbruik.
  const existing = await findExisting(store, reportNumber);
  if (existing) {
    const stored = await storedFor(reportNumber);
    // Het rapportnummer alleen bewijst geen eigenaarschap: alleen exact dezelfde aanvraag krijgt het opgeslagen rapport terug.
    if (!matchesRequest(existing, stored?.email)) return json({ error: CONFLICT_ERROR }, 409);
    // Eén begrensde herstelpoging voor een onderbroken verzending; dezelfde idempotentiesleutel voorkomt dubbele mail.
    if (stored?.delivery_status === "pending" && mayReceiveReportMail(d.email)) {
      const existingMeta = (existing as { meta?: Parameters<typeof sendReportMail>[1] }).meta ?? { reportNumber, name: fullName, municipality: d.municipality, date: new Date().toISOString() };
      let sent: { status: string; detail?: string };
      try { sent = await sendReportMail(existing, existingMeta, d.email, d.firstName); }
      catch (e) { console.error("Rapportmail herstellen mislukt", e); sent = { status: "failed", detail: "PDF of mail mislukt" }; }
      await db.from("quickscan_reports").update({ delivery_status: sent.status }).eq("report_number", reportNumber);
      return json({ ok: true, report: existing, deliveryStatus: sent.status, duplicate: true });
    }
    return json({ ok: true, report: existing, deliveryStatus: stored?.delivery_status ?? "failed", duplicate: true });
  }

  // Rate limiting per IP (gehasht), per uur.
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "onbekend";
  const ipHash = await sha256(`qs:${ip}`);
  const windowStart = new Date(Math.floor(Date.now() / 3_600_000) * 3_600_000).toISOString();
  const { data: rl } = await db.from("quickscan_rate_limits").select("count").eq("ip_hash", ipHash).eq("window_start", windowStart).maybeSingle();
  if ((rl?.count ?? 0) >= RATE_LIMIT_PER_HOUR) {
    const retryAt = new Date(Date.parse(windowStart) + 3_600_000).toISOString();
    return json({ error: "rate_limited", code: "RATE_LIMITED", retryAt }, 429);
  }
  await db.from("quickscan_rate_limits").upsert({ ip_hash: ipHash, window_start: windowStart, count: (rl?.count ?? 0) + 1 });

  const postal = /^\d{4}$/.test(d.municipality) ? d.municipality : null;
  const now = new Date().toISOString();
  const meta = { reportNumber, name: fullName, municipality: d.municipality, date: now };
  const snapshot = { ...report, meta };

  const result = await persistQuickscan(store, {
    reportNumber,
    snapshot,
    lead: {
      first_name: d.firstName, last_name: d.lastName, email: d.email.toLowerCase(), phone: d.phone || null,
      municipality: d.municipality, postal_code: postal,
      situation: (a.Q01 as string) ?? null, property_type: (a.Q02 as string) ?? null,
      construction_period: (a.Q03 as string) ?? null, decision_timing: (a.Q49 as string) ?? null,
      marketing_consent: d.marketingConsent, consent_version: CONSENT_VERSION, consent_timestamp: d.marketingConsent ? now : null,
    },
    responses: next ? next.responses : responsesFor(a, questionVersion),
    report: {
      report_number: reportNumber, rule_version: report.ruleVersion, report_version: report.reportVersion,
      barometer_score_internal: report.scoreInternal, barometer_category: report.category.id, information_coverage: report.unknown.level,
      domain_scores: report.domainScores, safety_flags: report.safety.map((s) => s.id), attention_points: report.points,
      unknown_information: report.unknown.items, combination_advice: report.combinations,
      recommended_package: report.v23.recommendation.productId, drone_recommendation: report.drone,
      delivery_status: deliveryStatus,
    },
    events: [
      { event_type: "rapport_aangemaakt", detail: reportNumber },
      { event_type: "email_voorbereid", detail: `Modus ${MAIL_MODE}` },
    ],
  });
  if (!result.ok) return json({ error: result.error }, result.status);
  // Ook een gelijktijdig duplicaat uit de databankfunctie wordt alleen aan dezelfde aanvraag teruggegeven.
  if (result.duplicate && !matchesRequest(result.snapshot, (await storedFor(reportNumber))?.email)) return json({ error: CONFLICT_ERROR }, 409);
  if (result.duplicate || !mayReceiveReportMail(d.email)) return json({ ok: true, report: result.snapshot, deliveryStatus, duplicate: result.duplicate });

  // Het opgeslagen snapshot wordt bezorgd; mailfouten wijzigen de registratie niet.
  let sent: { status: string; detail?: string };
  try { sent = await sendReportMail(result.snapshot, meta, d.email, d.firstName); }
  catch (e) { console.error("Rapportmail mislukt", e); sent = { status: "failed", detail: "PDF of mail mislukt" }; }
  {
    const notice = await sendMail({ from: MAIL_SENDER, to: resolveRecipients("lead_notification", null), reply_to: d.email,
      subject: `DIMAC | Nieuwe Quickscan ${reportNumber}`,
      text: `Nieuwe Quickscan-aanvraag\n\nNaam: ${meta.name}\nE-mail: ${d.email}\nTelefoon: ${d.phone || "Niet opgegeven"}\n${next ? "Postcode woning" : "Gemeente"}: ${d.municipality}\nWoningtype: ${a.Q02}\nRapportnummer: ${reportNumber}\nRapportmail: ${sent.status}\nMarketingtoestemming: ${d.marketingConsent ? "Ja" : "Nee"}` }, `quickscan-notice-${reportNumber}`);
    await db.from("quickscan_events").insert({ lead_id: (await db.from("quickscan_reports").select("lead_id").eq("report_number", reportNumber).single()).data?.lead_id, event_type: `lead_notification_${notice.status}`, detail: reportNumber });
  }
  await db.from("quickscan_reports").update({ delivery_status: sent.status }).eq("report_number", reportNumber);
  return json({ ok: true, report: result.snapshot, deliveryStatus: sent.status, duplicate: false });
});
