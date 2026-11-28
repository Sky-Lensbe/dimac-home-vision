import { ALLOW_INDEXING } from "../lib/site";
import { supabase } from "../integrations/supabase/client";
import { track } from "../lib/analytics";
import { DOMAINS, QUESTION_MAP, SKIP, STEP_TITLES, activeAnswers, buildReport, questionOptions, questionText, safetyFlags, stepTitle, visibleQuestions, type Answers, type QuickscanReport, type Question } from "../lib/quickscan";
import { readSaved, SESSION_KEY } from "../lib/quickscanSession";
import { downloadBlob } from "../lib/downloadBlob";
import type { ReportMeta } from "../lib/quickscanPdf";
import { reportVersionLabel, storedReport, type StoredReport } from "../lib/quickscanSnapshot";
import { QuickscanElement, defineElement, html, repeat } from "./shared";

class DimacQuickscan extends QuickscanElement {
  stage: "intro" | "questions" | "preview" | "form" | "report" = "intro";
  answers: Answers = {};
  currentId: string | null = null;
  catchUp = false;
  startedAt = 0;
  report: (QuickscanReport & { meta: ReportMeta }) | null = null;
  meta: ReportMeta | null = null;
  deliveryStatus = "unconfirmed";

  get questions(): Question[] {
    return visibleQuestions(activeAnswers(this.answers));
  }

  get questionIndex(): number {
    return this.currentId ? this.questions.findIndex((item) => item.id === this.currentId) : 0;
  }

  firstRender() {
    this.setRobots(false);
    const saved = readSaved(sessionStorage);
    if (saved && saved.stage !== "intro" && saved.stage !== "report") {
      this.answers = activeAnswers(saved.answers ?? {});
      const list = this.questions;
      this.currentId = list[Math.min(saved.index ?? 0, Math.max(0, list.length - 1))]?.id ?? null;
      this.stage = "questions";
      this.startedAt = saved.startedAt || Date.now();
      this.setRobots(true);
      this.requestRender();
    }
  }

  setRobots(noindex: boolean) {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (meta) meta.content = noindex || !ALLOW_INDEXING ? "noindex, nofollow" : "index, follow";
  }

  persist() {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({
      stage: this.stage,
      answers: activeAnswers(this.answers),
      index: Math.max(0, this.questionIndex),
      startedAt: this.startedAt,
    }));
  }

  start = () => {
    this.answers = {};
    this.currentId = null;
    this.catchUp = false;
    this.startedAt = Date.now();
    this.stage = "questions";
    this.setRobots(true);
    this.persist();
    this.requestRender();
    track("quickscan_start");
  };

  select = (value: string) => {
    const q = this.questions[this.questionIndex];
    if (!q) return;
    const current = activeAnswers(this.answers);
    if (!q.multi) {
      this.answers = { ...current, [q.id]: value };
    } else {
      const options = questionOptions(q, current);
      const selected = Array.isArray(current[q.id]) ? current[q.id] as string[] : [];
      const exclusive = options.find((option) => option.id === value)?.exclusive;
      const next = selected.includes(value)
        ? selected.filter((item) => item !== value)
        : exclusive
          ? [value]
          : [...selected.filter((item) => !options.find((option) => option.id === item)?.exclusive), value];
      this.answers = { ...current, [q.id]: next };
    }
    this.persist();
    this.requestRender();
  };

  skip = () => {
    const q = this.questions[this.questionIndex];
    if (!q || !q.optional || q.safety) return;
    this.answers = { ...activeAnswers(this.answers), [q.id]: SKIP };
    this.advance();
  };

  advance = () => {
    const q = this.questions[this.questionIndex];
    if (!q) return;
    const answers = activeAnswers(this.answers);
    const after = visibleQuestions(answers);
    const position = after.findIndex((item) => item.id === q.id);
    const nextOpen = (from: number) => after.findIndex((item, index) => index >= from && answers[item.id] === undefined);
    if (this.catchUp) {
      const firstMissing = nextOpen(0);
      if (firstMissing >= 0) this.currentId = after[firstMissing].id;
      else {
        this.catchUp = false;
        this.stage = "preview";
        this.setRobots(true);
      }
    } else if (position + 1 < after.length) {
      this.currentId = after[position + 1].id;
    } else {
      const firstMissing = nextOpen(0);
      if (firstMissing >= 0) {
        this.catchUp = true;
        this.currentId = after[firstMissing].id;
      } else {
        this.stage = "preview";
        this.setRobots(true);
      }
    }
    if (this.stage === "preview") track("quickscan_result_preview");
    this.persist();
    this.requestRender();
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  back = () => {
    const pos = this.questionIndex;
    if (pos <= 0) {
      this.stage = "intro";
      this.answers = {};
      this.currentId = null;
      this.catchUp = false;
      sessionStorage.removeItem(SESSION_KEY);
      this.setRobots(false);
    } else this.currentId = this.questions[pos - 1].id;
    this.persist();
    this.requestRender();
  };

  async submitLead(event: SubmitEvent) {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const values = Object.fromEntries(new FormData(form).entries());
    const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]');
    const status = form.querySelector<HTMLElement>("[data-quickscan-error]");
    if (submit) {
      submit.disabled = true;
      submit.textContent = "Rapport wordt opgemaakt…";
    }
    if (status) status.textContent = "";
    track("quickscan_lead_submit_attempt");
    try {
      const { data, error } = await supabase.functions.invoke("quickscan-submit", {
        body: {
          ...values,
          answers: activeAnswers(this.answers),
          marketingConsent: form.querySelector<HTMLInputElement>('[name="marketingConsent"]')?.checked ?? false,
          startedAt: this.startedAt,
        },
      });
      if (error || !data?.ok) throw new Error(data?.error ?? "Er ging iets mis. Probeer het later opnieuw.");
      this.report = data.report;
      this.meta = data.report.meta;
      this.deliveryStatus = data.deliveryStatus ?? "unconfirmed";
      this.stage = "report";
      this.setRobots(true);
      sessionStorage.removeItem(SESSION_KEY);
      track("quickscan_lead_saved");
      track("quickscan_report_generated");
      track("quickscan_report_view");
      this.requestRender();
    } catch (error) {
      if (status) status.textContent = error instanceof Error ? error.message : "Er kon geen verbinding gemaakt worden. Controleer uw internetverbinding en probeer opnieuw.";
      if (submit) {
        submit.disabled = false;
        submit.textContent = "Toon mijn volledige rapport";
      }
    }
  }

  async downloadPdf() {
    try {
      if (!this.report || !this.meta) throw new Error("Rapportgegevens ontbreken.");
      const { buildReportPdf } = await import("../lib/quickscanPdf");
      const blob = await buildReportPdf(this.report, this.meta);
      downloadBlob(blob, `DIMAC-Quickscan-${this.meta.reportNumber}.pdf`);
      track("quickscan_report_download");
    } catch {
      const status = this.shadowRoot?.querySelector<HTMLElement>("[data-pdf-error]");
      if (status) status.textContent = "Uw PDF kon niet worden gemaakt. Uw rapport blijft hieronder beschikbaar.";
    }
  }

  render() {
    const questions = this.questions;
    const q = questions[this.questionIndex];
    const answers = activeAnswers(this.answers);
    const report = this.stage === "preview" || this.stage === "form" ? buildReport(answers) : null;
    const savedReport = this.report;
    const reportMeta = this.meta;
    const deliveryMessage = this.deliveryStatus === "delivered"
      ? "E-mailaflevering is bevestigd."
      : this.deliveryStatus === "accepted"
        ? "De maildienst heeft het bericht aanvaard; aflevering in uw mailbox is niet bevestigd."
        : this.deliveryStatus === "failed"
          ? "E-mailverzending is mislukt. Uw rapport blijft hieronder beschikbaar."
          : this.deliveryStatus === "niet_geconfigureerd"
            ? "E-mail is niet geconfigureerd voor deze aanvraag. Uw rapport blijft hieronder beschikbaar."
            : "E-mailaflevering kon niet worden bevestigd. Uw rapport blijft hieronder beschikbaar.";
    return html`
      
      ${this.stage === "intro" ? html`
        <section class="quickscan-intro"><div class="container container--narrow"><span class="eyebrow">Gratis DIMAC Quickscan</span><h1>Hoe staat uw woning ervoor?</h1><p class="lead">Ontdek welke onderdelen van uw woning extra aandacht verdienen.</p><div class="quickscan-intro__copy"><p>Een woning kopen of renoveren? Niet elk aandachtspunt is meteen zichtbaar en niet elke veroudering betekent dat iets vervangen moet worden.</p><p>Beantwoord enkele gerichte vragen over uw woning en ontdek waar mogelijke renovatieprioriteiten liggen.</p><p>U ontvangt een persoonlijke renovatiebarometer en praktische aanbevelingen, afgestemd op uw antwoorden.</p></div><button class="button" @click=${this.start}>Start mijn gratis Quickscan <span>→</span></button><small>Gratis · Circa 5 minuten · Persoonlijk rapport</small><small>Voor het volledige rapport vragen we na de vragenlijst uw naam, e-mailadres en gemeente. De invultijd is indicatief.</small></div></section>
        <section class="quickscan-benefits"><div class="container quickscan-benefits__grid">${[
          ["Inzicht in uw woning", "Een eerste indicatie van mogelijke renovatieaandachtspunten."],
          ["Persoonlijke renovatiebarometer", "Een helder overzicht van de signalen die u zelf aangeeft."],
          ["Praktische aanbevelingen", "Welke onderdelen verdienen verdere beoordeling en welke renovaties bekijkt u best samen?"],
        ].map(([title, text]) => html`<article><h2>${title}</h2><p>${text}</p></article>`)}</div></section>
        <section class="quickscan-limits"><div class="container container--narrow"><p>De Quickscan is een eerste analyse op basis van uw antwoorden en vervangt geen inspectie ter plaatse.</p><p>Vanuit Diest actief in Limburg en Vlaams-Brabant. Wilt u meteen een inspectie ter plaatse? <a href="/woningscan#pakketten">Bekijk Woningscan en Woningscan Plus</a>.</p></div></section>
      ` : ""}
      ${this.stage === "questions" && q ? html`
        <section class="quickscan-step"><div class="container container--narrow">
          <ol class="step-indicator">${STEP_TITLES.map((title, index) => html`<li class=${q.step === index + 1 ? "is-current" : q.step > index + 1 ? "is-done" : ""}><span></span><small>${title}</small></li>`)}</ol>
          ${this.catchUp ? html`<p class="notice" role="status">Door uw latere antwoorden zijn enkele eerdere vragen nu relevant. Beantwoord ze nog, daarna ziet u uw resultaat.</p>` : ""}
          <p class="eyebrow">Stap ${q.step} van 4 — ${stepTitle(q.step, answers)}</p><h1>${questionText(q, answers)}</h1>${q.help ? html`<p class="fine-print">${q.help}</p>` : ""}
          <div class="answer-grid">${repeat(questionOptions(q, answers), (option) => option.id, (option) => {
            const value = answers[q.id];
            const selected = Array.isArray(value) ? value.includes(option.id) : value === option.id;
            return html`<button type="button" class="answer ${selected ? "is-selected" : ""}" aria-pressed=${String(selected)} @click=${() => this.select(option.id)}>${option.label}<span>${selected ? "✓" : ""}</span></button>`;
          })}</div>
          ${safetyFlags(answers).length ? html`<p class="notice notice--warning" role="status">U gaf een mogelijk veiligheidsrelevant aandachtspunt aan. Volg het advies van een bevoegde deskundige.</p>` : ""}
          <div class="button-row button-row--between"><button class="button button--outline" @click=${this.back}>← Vorige</button><div class="button-row">${q.optional && !q.safety ? html`<button class="button button--outline" @click=${this.skip}>Overslaan</button>` : ""}<button class="button" ?disabled=${answers[q.id] === undefined || answers[q.id] === SKIP} @click=${this.advance}>Volgende →</button></div></div>
          <p class="fine-print">Het aantal vragen past zich aan uw antwoorden aan.</p>
        </div></section>
      ` : ""}
      ${this.stage === "preview" && report ? html`
        <section class="quickscan-preview"><div class="container container--narrow"><span class="eyebrow">Gratis DIMAC Quickscan</span><h1>Uw eerste resultaten zijn klaar.</h1>
          <div class="barometer"><span class="eyebrow">Uw renovatiebarometer</span><h2>${report.category.label}</h2><p>${report.category.text}</p></div>
          <h3>${report.preview.headline}</h3><p>${report.preview.nuance}</p>
          <div class="button-row"><button class="button" @click=${() => { this.stage = "form"; this.requestRender(); track("quickscan_lead_form_view"); }}>Ontvang mijn volledige gratis rapport →</button><button class="button button--outline" @click=${() => { this.stage = "questions"; this.currentId = questions[questions.length - 1]?.id ?? null; this.requestRender(); }}>Antwoorden aanpassen</button></div>
        </div></section>
      ` : ""}
      ${this.stage === "form" ? html`
        <section class="section"><div class="container container--narrow"><span class="eyebrow">Uw persoonlijke woninganalyse is klaar</span><h1>Ontvang uw persoonlijk woningrapport</h1><p>Vul uw gegevens in en bekijk meteen uw volledige gratis DIMAC Quickscan-rapport online. U kunt het rapport ook als PDF downloaden.</p>
          <form class="form-grid" @submit=${(event: SubmitEvent) => this.submitLead(event)}>
            <label class="field"><span>Voornaam *</span><input name="firstName" required autocomplete="given-name" /></label><label class="field"><span>Achternaam *</span><input name="lastName" required autocomplete="family-name" /></label>
            <label class="field field--wide"><span>E-mailadres *</span><input type="email" name="email" required autocomplete="email" /></label><label class="field"><span>Gemeente of postcode *</span><input name="municipality" required /></label><label class="field"><span>Telefoon</span><input type="tel" name="phone" autocomplete="tel" /></label>
            <label class="sr-only">Website<input name="website" tabindex="-1" autocomplete="off" /></label>
            <p class="privacy-note field--wide">Wij gebruiken uw gegevens om uw rapport op te maken en beschikbaar te stellen. Lees onze <a href="/privacy">privacyverklaring</a>.</p>
            <label class="consent field--wide"><input type="checkbox" name="marketingConsent" /><span>Ja, uitsluitend DIMAC mag mij vrijblijvend contacteren over mijn renovatieplannen en passende DIMAC-diensten. Dit is vrijwillig en niet nodig voor uw rapport.</span></label>
            <p class="form-status form-status--error field--wide" data-quickscan-error role="alert"></p>
            <div class="field--wide button-row"><button class="button" type="submit">Toon mijn volledige rapport →</button><button class="button button--outline" type="button" @click=${() => { this.stage = "preview"; this.requestRender(); }}>← Terug</button></div>
          </form>
        </div></section>
      ` : ""}
      ${this.stage === "report" && savedReport && reportMeta ? html`
        <section class="section"><div class="container container--narrow"><span class="eyebrow">DIMAC Quickscan · Rapport ${reportMeta.reportNumber}</span><h1>Uw woningrapport is klaar.</h1><p>${reportMeta.name} · ${reportMeta.municipality} · ${new Date(reportMeta.date).toLocaleDateString("nl-BE")}</p>
          <p class="notice">${deliveryMessage}</p>
          <div class="button-row no-print"><button class="button" @click=${this.downloadPdf}>Download mijn PDF</button><button class="button button--outline" @click=${() => window.print()}>Rapport printen</button><button class="button button--outline" @click=${this.start}>Nieuwe Quickscan</button></div><p class="form-status form-status--error" data-pdf-error role="alert"></p>
          <div class="report-panel"><h2>${savedReport.category.label}</h2><p>${savedReport.summary}</p><h3>Uw woningprofiel</h3>
            <dl>${repeat(savedReport.profile, (item) => item.label, (item) => html`<div><dt>${item.label}</dt><dd>${item.value}</dd></div>`)}</dl>
            ${savedReport.points.length ? html`<h3>Aandachtspunten</h3><ul>${repeat(savedReport.points, (item) => item.id, (item) => html`<li><strong>${item.title}</strong>${item.text ? html` — ${item.text}` : ""}</li>`)}</ul>` : ""}
            ${savedReport.safety.length ? html`<h3>Veiligheid</h3><ul>${repeat(savedReport.safety, (item) => `${item.id}-${item.collective}`, (item) => html`<li><strong>${item.title}</strong> — ${item.text}</li>`)}</ul>` : ""}
            <p class="fine-print">${savedReport.limits}</p>
          </div>
        </div></section>
      ` : ""}
    `;
  }
}


defineElement("dimac-quickscan", DimacQuickscan);
