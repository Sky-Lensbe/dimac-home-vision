import { supabase } from "../../integrations/supabase/client";
import type { Database, Json } from "../../integrations/supabase/types";
import { DOMAINS, QUESTION_MAP, SKIP, activeAnswers, questionOptions, questionText, type Answers } from "../../lib/quickscan";
import { downloadBlob } from "../../lib/downloadBlob";
import { reportVersionLabel, storedReport, type StoredReport } from "../../lib/quickscanSnapshot";
import { AdminElement, customElement, html, repeat } from "../shared";
import { ADMIN_STATUSES, adminChartData, type ChartValue } from "../admin-charts";

type AdminLead = Database["public"]["Tables"]["quickscan_leads"]["Row"] & {
  quickscan_reports: Database["public"]["Tables"]["quickscan_reports"]["Row"][];
};
type AdminContactRequest = Database["public"]["Tables"]["contact_submissions"]["Row"];

const DELIVERY_LABELS: Record<string, string> = {
  pending: "In wachtrij",
  sending: "Wordt aangeboden",
  accepted: "Door afleverdienst aanvaard; aflevering niet bevestigd",
  delivered: "Aflevering bevestigd",
  failed: "Verzending mislukt",
  retry_scheduled: "Nieuwe poging gepland",
  aangemaakt: "Aangemaakt",
  klaar: "Klaar voor verzending",
  geaccepteerd: "Door provider geaccepteerd",
  afgeleverd: "Afgeleverd",
  fout: "Fout",
  niet_geconfigureerd: "Niet verzonden (testmodus)",
};

function snapshotCategory(snapshot: Json): string | undefined {
  if (typeof snapshot !== "object" || snapshot === null || Array.isArray(snapshot)) return;
  const category = snapshot.category;
  if (typeof category !== "object" || category === null || Array.isArray(category)) return;
  return typeof category.label === "string" ? category.label : undefined;
}

function firstAttentionTitle(attentionPoints: Json): string | undefined {
  if (!Array.isArray(attentionPoints)) return;
  const first = attentionPoints[0];
  if (typeof first !== "object" || first === null || Array.isArray(first)) return;
  return typeof first.title === "string" ? first.title : undefined;
}

function donutChart(title: string, values: ChartValue[], total: number) {
  const first = values[0].count / total * 360;
  const second = (values[0].count + values[1].count) / total * 360;
  return html`<article class="admin-chart">
    <h2>${title}</h2>
    <div class="admin-donut" aria-hidden="true" style="background: conic-gradient(var(--accent) 0deg ${first}deg, var(--chart-secondary) ${first}deg ${second}deg, var(--warm-deep) ${second}deg 360deg)">
      <div><strong>${Math.round(values[0].count / total * 100)}%</strong><span>${values[0].label}</span></div>
    </div>
    <dl class="admin-chart-legend">${values.map((item, index) => html`<div>
      <dt><span class="admin-chart-key admin-chart-key--${index}" aria-hidden="true"></span>${item.label}</dt>
      <dd>${item.count}</dd>
    </div>`)}</dl>
  </article>`;
}

@customElement("dimac-admin")
class DimacAdmin extends AdminElement {
  session: import("@supabase/supabase-js").Session | null = null;
  isAdmin: boolean | null = null;
  loading = true;
  leads: AdminLead[] = [];
  requests: AdminContactRequest[] = [];
  openLead: string | null = null;
  search = "";
  statusFilter = "";
  responses: Pick<Database["public"]["Tables"]["quickscan_responses"]["Row"], "question_id" | "answer_value">[] = [];
  events: Database["public"]["Tables"]["quickscan_events"]["Row"][] = [];
  detailLoading = false;
  notes = "";
  error = "";
  requestError = "";
  detailError = "";
  authRevision = 0;
  unsubscribe?: () => void;

  async firstRender() {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      this.session = session;
      const revision = ++this.authRevision;
      this.isAdmin = null;
      this.leads = [];
      this.requests = [];
      this.openLead = null;
      this.responses = [];
      this.events = [];
      this.notes = "";
      this.loading = true;
      this.error = "";
      this.requestError = "";
      this.detailError = "";
      this.requestRender();
      void this.loadAccess(revision);
    });
    this.unsubscribe = () => data.subscription.unsubscribe();
    const { data: sessionData, error } = await supabase.auth.getSession();
    if (error) {
      this.error = "De beveiligde sessie kon niet worden gecontroleerd. Probeer opnieuw.";
      this.loading = false;
      this.requestRender();
      return;
    }
    if (!this.session) this.session = sessionData.session;
    await this.loadAccess(this.authRevision);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.unsubscribe?.();
  }

  async loadAccess(revision: number) {
    if (!this.session) {
      this.isAdmin = false;
      this.loading = false;
      this.requestRender();
      return;
    }
    const userId = this.session.user.id;
    const { data, error } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .eq("role", "admin")
      .maybeSingle();
    if (revision !== this.authRevision || this.session?.user.id !== userId) return;
    if (error) {
      this.error = "De toegangsrechten konden niet worden gecontroleerd.";
      this.isAdmin = false;
      this.loading = false;
      this.requestRender();
      return;
    }
    this.isAdmin = Boolean(data);
    if (this.isAdmin) await this.loadLeads(revision);
    else {
      this.loading = false;
      this.requestRender();
    }
  }

  async loadLeads(revision = this.authRevision) {
    const [leadsResult, requestsResult] = await Promise.all([
      supabase
      .from("quickscan_leads")
      .select("*, quickscan_reports(*)")
      .order("created_at", { ascending: false }),
      supabase.from("contact_submissions").select("*").order("created_at", { ascending: false }).limit(200),
    ]);
    if (revision !== this.authRevision) return;
    if (leadsResult.error) {
      this.error = "De Quickscan-leads konden niet worden geladen.";
    } else {
      this.leads = leadsResult.data ?? [];
      this.error = "";
    }
    if (requestsResult.error) this.requestError = "Contact- en Woningscan-aanvragen konden niet worden geladen.";
    else {
      this.requests = requestsResult.data ?? [];
      this.requestError = "";
    }
    this.loading = false;
    this.requestRender();
  }

  get filteredLeads() {
    const query = this.search.trim().toLocaleLowerCase("nl-BE");
    return this.leads.filter((lead) =>
      (!this.statusFilter || lead.status === this.statusFilter)
      && (!query || `${lead.first_name} ${lead.last_name} ${lead.municipality} ${lead.email}`.toLocaleLowerCase("nl-BE").includes(query)));
  }

  async selectLead(lead: AdminLead) {
    this.openLead = lead.id;
    this.responses = [];
    this.events = [];
    this.notes = lead.notes ?? "";
    this.detailLoading = true;
    this.detailError = "";
    this.requestRender();
    const [responsesResult, eventsResult] = await Promise.all([
      supabase.from("quickscan_responses").select("question_id, answer_value").eq("lead_id", lead.id),
      supabase.from("quickscan_events").select("*").eq("lead_id", lead.id).order("created_at"),
    ]);
    if (this.openLead !== lead.id) return;
    if (responsesResult.error || eventsResult.error) {
      this.detailError = "De antwoorden of historiek konden niet volledig worden geladen.";
    } else {
      this.responses = responsesResult.data ?? [];
      this.events = eventsResult.data ?? [];
    }
    this.detailLoading = false;
    this.requestRender();
  }

  async signIn(event: SubmitEvent) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget as HTMLFormElement).entries());
    const { error } = await supabase.auth.signInWithPassword({
      email: String(values.email),
      password: String(values.password),
    });
    if (error) {
      this.error = "Aanmelden mislukt. Controleer uw gegevens.";
      this.requestRender();
    }
  }

  async signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      this.error = "Afmelden is niet gelukt. Probeer opnieuw.";
      this.requestRender();
    }
  }

  async updateStatus(event: Event, leadId: string) {
    const status = (event.currentTarget as HTMLSelectElement).value;
    const { data, error } = await supabase.from("quickscan_leads").update({ status }).eq("id", leadId).select("id").maybeSingle();
    if (error || !data) {
      this.error = "De status kon niet worden opgeslagen.";
      this.requestRender();
    } else {
      const { error: eventError } = await supabase.from("quickscan_events").insert({
        lead_id: leadId,
        event_type: "status_aangepast",
        detail: status,
      });
      if (eventError) {
        await this.loadLeads();
        const currentLead = this.leads.find((lead) => lead.id === leadId);
        if (currentLead && this.openLead === leadId) await this.selectLead(currentLead);
        this.error = "De status is opgeslagen, maar de historiek kon niet worden bijgewerkt.";
        this.requestRender();
        return;
      }
      await this.loadLeads();
      const currentLead = this.leads.find((lead) => lead.id === leadId);
      if (currentLead && this.openLead === leadId) await this.selectLead(currentLead);
    }
  }

  async deleteLead(leadId: string) {
    if (!window.confirm("Deze lead en alle gekoppelde gegevens definitief verwijderen?")) return;
    const { data, error } = await supabase.from("quickscan_leads").delete().eq("id", leadId).select("id").maybeSingle();
    if (error || !data) {
      this.detailError = "De lead kon niet worden verwijderd.";
      this.requestRender();
      return;
    }
    this.openLead = null;
    this.responses = [];
    this.events = [];
    await this.loadLeads();
  }

  async saveNotes(leadId: string) {
    const { data, error } = await supabase.from("quickscan_leads").update({ notes: this.notes }).eq("id", leadId).select("id").maybeSingle();
    if (error || !data) {
      this.detailError = "De notitie kon niet worden opgeslagen.";
      this.requestRender();
      return;
    }
    const { error: eventError } = await supabase.from("quickscan_events").insert({
      lead_id: leadId,
      event_type: "notitie_bijgewerkt",
      detail: null,
    });
    if (eventError) {
      await this.loadLeads();
      const currentLead = this.leads.find((item) => item.id === leadId);
      if (currentLead && this.openLead === leadId) await this.selectLead(currentLead);
      this.detailError = "De notitie is opgeslagen, maar de historiek kon niet worden bijgewerkt.";
      this.requestRender();
      return;
    }
    await this.loadLeads();
    const updatedLead = this.leads.find((item) => item.id === leadId);
    if (updatedLead && this.openLead === leadId) await this.selectLead(updatedLead);
  }

  async downloadLeadPdf(snapshot: Readonly<StoredReport>) {
    try {
      const { buildReportPdf } = await import("../../lib/quickscanPdf");
      const blob = await buildReportPdf(snapshot, snapshot.meta);
      downloadBlob(blob, `DIMAC-Quickscan-${snapshot.meta.reportNumber}.pdf`);
    } catch {
      this.detailError = "Het opgeslagen rapport kon niet als PDF worden gemaakt.";
      this.requestRender();
    }
  }

  exportCsv() {
    const rows = [
      ["Datum", "Voornaam", "Naam", "E-mail", "Telefoon", "Gemeente", "Situatie", "Categorie", "Pakket", "Marketing", "Status"],
      ...this.filteredLeads.map((lead) => {
        const report = lead.quickscan_reports?.[0];
        return [
          lead.created_at, lead.first_name, lead.last_name, lead.email, lead.phone ?? "", lead.municipality,
          lead.situation ?? "", report?.barometer_category ?? "", report?.recommended_package ?? "",
          lead.marketing_consent ? "ja" : "nee", lead.status,
        ];
      }),
    ];
    const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(";")).join("\n");
    downloadBlob(new Blob([csv], { type: "text/csv;charset=utf-8" }), "quickscan-leads.csv");
  }

  render() {
    const lead = this.leads.find((item) => item.id === this.openLead);
    const charts = adminChartData(this.leads);
    return html`
      
      <section class="section admin-section"><div class="container">
        ${!this.session ? html`
          <div class="container--narrow"><span class="eyebrow">Beveiligd beheer</span><h1>Quickscan-dashboard</h1><p>Log in met een beheerdersaccount om Quickscan-aanvragen te bekijken.</p>
            <form class="form-grid" @submit=${(event: SubmitEvent) => this.signIn(event)}>
              <label class="field field--wide"><span>E-mailadres</span><input name="email" type="email" autocomplete="username" required /></label>
              <label class="field field--wide"><span>Wachtwoord</span><input name="password" type="password" autocomplete="current-password" required /></label>
              ${this.error ? html`<p class="form-status form-status--error field--wide" role="alert">${this.error}</p>` : ""}
              <button class="button" type="submit">Aanmelden</button>
            </form>
          </div>
        ` : this.loading ? html`<p role="status">Toegang en aanvragen laden…</p>` : !this.isAdmin ? html`
          <div class="container--narrow"><span class="eyebrow">Beveiligd beheer</span><h1>Geen toegang</h1>${this.error ? html`<p class="form-status form-status--error" role="alert">${this.error}</p>` : ""}<p>Dit account heeft geen toegang tot het Quickscan-dashboard.</p><button class="button button--outline" @click=${() => this.signOut()}>Afmelden</button></div>
        ` : html`
          <div class="admin-heading"><div><span class="eyebrow">Beveiligd beheer</span><h1>Quickscan-leads</h1><p>Antwoorden zijn zelfgerapporteerde informatie, geen geverifieerde technische inspecties.</p></div><button class="button button--outline" @click=${() => this.signOut()}>Afmelden</button></div>
          ${this.error ? html`<p class="form-status form-status--error" role="alert">${this.error}</p>` : ""}
          <div class="admin-stats">
            ${[
              ["Leads", charts.total],
              ["Nieuw", charts.statuses[0].count],
              ["Drone-advies", charts.drone[0].count],
              ["Marketingtoestemming", charts.marketing[0].count],
            ].map(([label, count]) => html`<article><span>${label}</span><strong>${count}</strong></article>`)}
          </div>
          ${!this.error ? html`<section class="admin-chart-section" aria-labelledby="admin-charts-title">
            <h2 id="admin-charts-title">Quickscan-overzicht</h2>
            <p>Gebaseerd op ${charts.total} geladen leads. De zoek- en statusfilters hieronder veranderen dit overzicht niet.</p>
            ${charts.total ? html`<div class="admin-charts">
              <article class="admin-chart"><h2>Opvolgstatus</h2>
                <dl class="admin-status-chart">${charts.statuses.map((item) => html`<div>
                  <dt>${item.label}</dt><dd>${item.count}<span class="admin-chart-track" aria-hidden="true"><span style="width: ${item.count / charts.total * 100}%"></span></span></dd>
                </div>`)}</dl>
              </article>
              ${donutChart("Drone-advies", charts.drone, charts.total)}
              ${donutChart("Marketingtoestemming", charts.marketing, charts.total)}
            </div>` : html`<p class="admin-chart-empty">Nog geen Quickscan-leads om grafieken te tonen.</p>`}
          </section>` : ""}
          <div class="admin-controls">
            <input aria-label="Zoeken op naam, gemeente of e-mail" placeholder="Zoeken op naam, gemeente, e-mail" .value=${this.search} @input=${(event: Event) => { this.search = (event.currentTarget as HTMLInputElement).value; this.requestRender(); }} />
            <select aria-label="Filter op status" .value=${this.statusFilter} @change=${(event: Event) => { this.statusFilter = (event.currentTarget as HTMLSelectElement).value; this.requestRender(); }}><option value="">Alle statussen</option>${ADMIN_STATUSES.map(([status, label]) => html`<option value=${status}>${label}</option>`)}</select>
            <button class="button button--outline" @click=${() => this.exportCsv()}>Exporteren (CSV)</button>
          </div>
          <p>${this.filteredLeads.length} van ${this.leads.length} Quickscan-aanvragen</p>
          <div class="admin-table"><table><thead><tr><th>Datum</th><th>Naam</th><th>Gemeente</th><th>Situatie</th><th>Belangrijkste punt</th><th>Categorie</th><th>Pakket</th><th>Marketing</th><th>Status</th></tr></thead><tbody>
            ${this.filteredLeads.length ? repeat(this.filteredLeads, (item) => item.id, (item) => {
              const report = item.quickscan_reports?.[0];
              return html`<tr>
                <td>${new Date(item.created_at).toLocaleDateString("nl-BE")}</td>
                <td><button class="text-link" @click=${() => this.selectLead(item)}>${item.first_name} ${item.last_name}</button></td>
                <td>${item.municipality}</td><td>${item.situation ?? "—"}</td>
                <td>${report ? firstAttentionTitle(report.attention_points) ?? "—" : "—"}</td>
                <td>${report ? snapshotCategory(report.report_snapshot) ?? report.barometer_category : "—"}</td><td>${report?.recommended_package ?? "—"}</td>
                <td>${item.marketing_consent ? "Ja" : "Nee"}</td>
                <td><select aria-label="Status voor ${item.first_name} ${item.last_name}" .value=${item.status} @change=${(event: Event) => this.updateStatus(event, item.id)}>${ADMIN_STATUSES.map(([status, label]) => html`<option value=${status} ?disabled=${status === "contact_toegelaten" && !item.marketing_consent}>${label}</option>`)}</select></td>
              </tr>`;
            }) : html`<tr><td colspan="9">Geen aanvragen voor deze filters.</td></tr>`}
          </tbody></table></div>
          ${lead ? this.renderLeadDetail(lead) : ""}
          <section class="admin-requests">
            <div class="admin-heading"><div><h2>Contact- en Woningscan-aanvragen</h2><p>Opgeslagen aanvragen blijven beschikbaar, ook wanneer een e-mail niet is afgeleverd.</p></div><button class="button button--outline" @click=${() => this.loadLeads()}>Vernieuwen</button></div>
            ${this.requestError ? html`<p class="form-status form-status--error" role="alert">${this.requestError}</p>` : this.requests.length ? repeat(this.requests, (request) => request.id, (request) => html`<details class="admin-request"><summary>${new Date(request.created_at).toLocaleString("nl-BE")} — ${request.name} — ${request.form_type}</summary><a href="mailto:${request.email}">${request.email}</a><p>Melding: ${request.owner_status === "accepted" ? "Door maildienst aanvaard" : request.owner_status === "failed" ? "Mislukt — aanvraag blijft bewaard" : "In voorbereiding"}</p><dl>${Object.entries((request.payload ?? {}) as Record<string, Json>).filter(([key, value]) => !["website", "startedAt", "id", "type"].includes(key) && value !== null && value !== "").map(([key, value]) => html`<div><dt>${key}</dt><dd>${typeof value === "string" ? value : JSON.stringify(value)}</dd></div>`)}</dl></details>`) : html`<p>Nog geen aanvragen.</p>`}
          </section>
        `}
      </div></section>
    `;
  }

  renderLeadDetail(lead: AdminLead) {
    const report = lead.quickscan_reports?.[0];
    const snapshot = report?.report_snapshot ? storedReport(report.report_snapshot as unknown as StoredReport) : undefined;
    const answers: Answers = {};
    for (const response of this.responses) {
      if (typeof response.answer_value === "string") answers[response.question_id] = response.answer_value;
      else if (Array.isArray(response.answer_value) && response.answer_value.every((value): value is string => typeof value === "string")) {
        answers[response.question_id] = response.answer_value;
      }
    }
    return html`<div class="admin-detail-backdrop" @click=${(event: Event) => { if (event.target === event.currentTarget) { this.openLead = null; this.requestRender(); } }}>
    <div class="admin-detail" role="dialog" aria-labelledby="admin-detail-title" @keydown=${(event: KeyboardEvent) => { if (event.key === "Escape") { this.openLead = null; this.requestRender(); } }}>
      <div class="admin-detail__heading"><h2 id="admin-detail-title">${lead.first_name} ${lead.last_name}</h2><button class="button button--outline" @click=${() => { this.openLead = null; this.requestRender(); }}>Sluiten</button></div>
      <p><a href="mailto:${lead.email}">${lead.email}</a>${lead.phone ? ` · ${lead.phone}` : ""} · ${lead.municipality}</p>
      <p>Marketingtoestemming: ${lead.marketing_consent ? `ja (${lead.consent_timestamp ? new Date(lead.consent_timestamp).toLocaleString("nl-BE") : "tijdstip onbekend"})` : "nee"}</p>
      <p>${lead.situation ?? "Situatie onbekend"} · ${lead.property_type ?? "Woningtype onbekend"} · ${lead.construction_period ?? "Bouwperiode onbekend"} · ${lead.decision_timing ?? "Timing onbekend"}</p>
      <div class="admin-controls"><select aria-label="Status voor ${lead.first_name} ${lead.last_name}" .value=${lead.status} @change=${(event: Event) => this.updateStatus(event, lead.id)}>${ADMIN_STATUSES.map(([status, label]) => html`<option value=${status} ?disabled=${status === "contact_toegelaten" && !lead.marketing_consent}>${label}</option>`)}</select>
        ${snapshot ? html`<button class="button button--outline" @click=${() => this.downloadLeadPdf(snapshot)}>PDF downloaden</button>` : ""}
        <button class="button button--outline button--danger" @click=${() => this.deleteLead(lead.id)}>Lead verwijderen</button>
      </div>
      ${this.detailError ? html`<p class="form-status form-status--error" role="alert">${this.detailError}</p>` : ""}
      ${this.detailLoading ? html`<p role="status">Antwoorden en historiek laden…</p>` : ""}
      ${snapshot ? html`<div class="admin-report"><p>Rapport ${report?.report_number} · ${reportVersionLabel(snapshot)} (opgeslagen, niet herberekend) · verzendstatus: ${report ? DELIVERY_LABELS[report.delivery_status] ?? report.delivery_status : "onbekend"}</p>
        <h3>${snapshot.category.label}</h3><p>${snapshot.category.text}</p><p>Informatie: ${snapshot.unknown.label}</p>
        <h3>Domeinscores</h3><ul>${DOMAINS.map((domain) => html`<li>${domain.name}: ${snapshot.domainScores[domain.code] ?? "onbekend"}</li>`)}</ul>
        ${snapshot.safety.length ? html`<h3>Veiligheidsmeldingen</h3><ul>${snapshot.safety.map((item) => html`<li>${item.id} — ${item.title}</li>`)}</ul>` : ""}
        <h3>Aandachtspunten</h3><ul>${snapshot.points.map((item) => html`<li>${item.title}</li>`)}</ul>
        <h3>Onbekende informatie</h3><ul>${snapshot.unknown.items.map((item) => html`<li>${item.label}</li>`)}</ul>
        <h3>Combinaties</h3><ul>${snapshot.combinations.map((item) => html`<li>${item.title}</li>`)}</ul>
        <p>Advies: ${report?.recommended_package ?? "geen pakket"} · Drone: ${snapshot.drone ? "ja" : "nee"}</p>
      </div>` : ""}
      <h3>Antwoorden</h3><dl>${this.responses.map((response) => {
        const question = QUESTION_MAP[response.question_id];
        const value = response.answer_value;
        const options = question ? questionOptions(question, answers) : [];
        const values = Array.isArray(value) ? value : [value];
        const frozenAnswer = snapshot?.answerLabels?.[response.question_id];
        const answerLabel = frozenAnswer?.a ?? values.map((entry) => entry === SKIP ? "Overgeslagen" : options.find((option) => option.id === entry)?.label ?? String(entry)).join(", ");
        const questionLabel = frozenAnswer?.q ?? `${question ? questionText(question, answers) : response.question_id} (labels volgens huidige versie)`;
        return html`<div><dt>${questionLabel}</dt><dd>${answerLabel}</dd></div>`;
      })}</dl>
      <label class="field"><span>Interne notities</span><textarea .value=${this.notes} @input=${(event: Event) => { this.notes = (event.currentTarget as HTMLTextAreaElement).value; }}></textarea></label>
      <button class="button button--outline" @click=${() => this.saveNotes(lead.id)}>Notitie opslaan</button>
      <h3>Historiek</h3><ul>${this.events.map((event) => html`<li>${new Date(event.created_at).toLocaleString("nl-BE")} — ${event.event_type}${event.detail ? `: ${event.detail}` : ""}</li>`)}</ul>
    </div></div>`;
  }
}


