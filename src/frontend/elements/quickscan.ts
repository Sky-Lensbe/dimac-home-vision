import { ALLOW_INDEXING, COMPANY } from "../../lib/constants";
import { supabase } from "../../integrations/supabase/client";
import { track } from "../../lib/analytics";
import { CATEGORIES, QUESTION_VERSION, SAFETY_TEXT, SKIP, buildReport, safetyFlags, type Answers, type QuickscanReport } from "../../lib/quickscan";
import { LIVE_QUESTIONNAIRE, TEST_SESSION_KEY, isTestVersion, type WizardQuestion as Question, type WizardQuestionnaire } from "../../lib/questionnaire";
import { readSaved, resumesCatchUp, SESSION_KEY, type Saved } from "../../lib/quickscanSession";
import { downloadBlob } from "../../lib/downloadBlob";
import { openReportPdf } from "../../lib/openReportPdf";
import type { ReportMeta } from "../../lib/quickscanPdf";
import type { QuickscanReport23 } from "../../lib/quickscanReport";
import { QuickscanElement, customElement, html, repeat } from "../shared";
import { rateLimitMessage } from "../../lib/rateLimitMessage";
import { resolveAcuteSafety, SAFETY_ERROR_CODE } from "../../../supabase/functions/_shared/quickscan/safety239";
import { safetyBlock } from "../safety";

const LENGTH = /^\d{1,3}([.,]\d{1,2})?$/;

/** Existing non-acute warnings do not activate the admission block. */
function wizardSafety(ids: ReturnType<typeof safetyFlags>) {
  const regular = ids.filter(id => id !== "SAFE-01" && id !== "SAFE-02");
  if (!regular.length) return "";
  return html`<div class="report-safety">${regular.map(id => html`<article><strong>${SAFETY_TEXT[id].title}</strong><p>${SAFETY_TEXT[id].text}</p></article>`)}</div>`;
}

@customElement("dimac-quickscan")
class DimacQuickscan extends QuickscanElement {
  stage: "intro" | "questions" | "preview" | "form" | "report" = "intro";
  answers: Answers = {};
  currentId: string | null = null;
  catchUp = false;
  startedAt = 0;
  report: (QuickscanReport & { meta: ReportMeta } & Partial<Pick<QuickscanReport23, "v23" | "v232" | "v233" | "v234" | "v235">>) | null = null;
  meta: ReportMeta | null = null;
  deliveryStatus = "unconfirmed";
  pdfBusy = false;
  pdfMessage = "";
  pdfError = "";
  recommendationObserver?: IntersectionObserver;
  /** Test version (?versie=nieuw): next questionnaire and report, local only, separate session, no personal data. */
  testVersion = typeof location !== "undefined" && isTestVersion(location.search);
  qn: WizardQuestionnaire = LIVE_QUESTIONNAIRE;
  /** The live bank unless the test version has been loaded. */
  get bank(): WizardQuestionnaire { return this.qn ?? LIVE_QUESTIONNAIRE; }
  ready = !this.testVersion;
  testError = "";
  /** What was typed in a year or length field while it is not a valid answer. */
  typedDraft: { id: string; raw: string } | null = null;
  /** The report presentation is loaded when a report is shown, so the questionnaire itself stays light. */
  reportView: typeof import("../quickscan-report").reportView | null = null;
  async loadReportView() { this.reportView ??= (await import("../quickscan-report")).reportView; }
  get sessionKey() { return this.testVersion ? TEST_SESSION_KEY : SESSION_KEY; }
  track(...args: Parameters<typeof track>) { if (!this.testVersion) track(...args); }

  get questions(): Question[] {
    return this.bank.visibleQuestions(this.bank.activeAnswers(this.answers));
  }

  get acuteSafety() { return resolveAcuteSafety(this.answers); }

  get questionIndex(): number {
    return this.currentId ? this.questions.findIndex((item) => item.id === this.currentId) : 0;
  }

  firstRender() {
    this.setRobots(false);
    this.track("quickscan_view", { page_type: "quickscan" });
    if (this.testVersion) { void this.loadTestVersion(); return; }
    this.resume(readSaved(sessionStorage));
  }

  async loadTestVersion() {
    const { QUESTIONNAIRE_237 } = await import("../../lib/quickscanTest237");
    this.qn = QUESTIONNAIRE_237;
    this.ready = true;
    let saved: Saved | null = null;
    try { saved = JSON.parse(sessionStorage.getItem(TEST_SESSION_KEY) ?? "null"); } catch { saved = null; }
    this.resume(saved);
    this.requestRender();
  }

  resume(saved: Saved | null) {
    if (saved && saved.stage !== "intro" && saved.stage !== "report") {
      this.answers = resolveAcuteSafety(saved.answers ?? {}).blocked ? saved.answers : this.bank.activeAnswers(saved.answers ?? {});
      const list = this.questions;
      this.currentId = list.find((question) => question.id === saved.currentId)?.id
        ?? list[Math.min(saved.index ?? 0, Math.max(0, list.length - 1))]?.id ?? null;
      // A reload during catch-up continues with the open earlier questions, never with the answered later ones.
      this.catchUp = resumesCatchUp(saved, list.map((question) => question.id), this.bank.activeAnswers(this.answers), this.currentId);
      this.stage = "questions";
      this.startedAt = saved.startedAt || Date.now();
      this.setRobots(true);
      this.requestRender();
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.recommendationObserver?.disconnect();
  }

  setRobots(noindex: boolean) {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (meta) meta.content = noindex || !ALLOW_INDEXING ? "noindex, nofollow" : "index, follow";
  }

  persist() {
    sessionStorage.setItem(this.sessionKey, JSON.stringify({
      stage: this.stage,
      answers: this.acuteSafety.blocked ? this.answers : this.bank.activeAnswers(this.answers),
      index: Math.max(0, this.questionIndex),
      currentId: this.currentId,
      catchUp: this.catchUp,
      startedAt: this.startedAt,
    }));
  }

  start = () => {
    if (this.acuteSafety.blocked) return;
    this.answers = {};
    this.currentId = null;
    this.catchUp = false;
    this.startedAt = Date.now();
    this.stage = "questions";
    this.setRobots(true);
    this.persist();
    this.requestRender();
    this.track("quickscan_start");
  };

  restart = () => {
    if (this.acuteSafety.blocked && !this.report) return;
    this.recommendationObserver?.disconnect();
    this.answers = {};
    this.currentId = null;
    this.catchUp = false;
    this.report = null;
    this.meta = null;
    this.stage = "intro";
    sessionStorage.removeItem(this.sessionKey);
    this.setRobots(false);
    this.requestRender();
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  select = (value: string) => {
    const q = this.questions[this.questionIndex];
    if (!q) return;
    this.selectAnswer(q, value);
  };

  selectAnswer = (q: Question, value: string) => {
    const current = this.acuteSafety.blocked ? this.answers : this.bank.activeAnswers(this.answers);
    if (!q.multi) {
      this.answers = { ...current, [q.id]: value };
    } else {
      const options = this.bank.questionOptions(q, current);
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
    if (this.acuteSafety.blocked) return;
    const q = this.questions[this.questionIndex];
    if (!q || !q.optional || q.safety) return;
    this.answers = { ...this.bank.activeAnswers(this.answers), [q.id]: SKIP };
    this.advance();
  };

  advance = () => {
    if (this.acuteSafety.blocked) return;
    const q = this.questions[this.questionIndex];
    if (!q) return;
    const answers = this.bank.activeAnswers(this.answers);
    const after = this.bank.visibleQuestions(answers);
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
      if (after[position + 1].step !== q.step) this.track("quickscan_step_complete", { item_id: String(q.step) });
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
    if (this.stage === "preview" && this.testVersion) { void this.showTestReport(); return; }
    if (this.stage === "preview") this.track("quickscan_result_preview");
    this.persist();
    this.requestRender();
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  /** Year field: a valid year within the allowed range is the answer; anything else clears a previously typed year. */
  setYear = (q: Question, raw: string) => {
    const current = this.acuteSafety.blocked ? this.answers : this.bank.activeAnswers(this.answers);
    const [min, max] = q.yearRange ? q.yearRange(current) : [1500, new Date().getFullYear()];
    const next = { ...current };
    if (/^\d{4}$/.test(raw) && Number(raw) >= min && Number(raw) <= max) next[q.id] = raw;
    else if (typeof next[q.id] === "string" && /^\d{4}$/.test(next[q.id] as string)) delete next[q.id];
    this.typedDraft = { id: q.id, raw };
    this.answers = next;
    this.persist();
    this.requestRender();
  };

  /** Length field in metres (comma or point): a valid value is the answer; anything else clears a previously typed value. */
  setLength = (q: Question, raw: string) => {
    const current = this.acuteSafety.blocked ? this.answers : this.bank.activeAnswers(this.answers);
    const next = { ...current };
    if (LENGTH.test(raw) && Number(raw.replace(",", ".")) > 0 && Number(raw.replace(",", ".")) <= 200) next[q.id] = raw;
    else if (typeof next[q.id] === "string" && LENGTH.test(next[q.id] as string)) delete next[q.id];
    this.typedDraft = { id: q.id, raw };
    this.answers = next;
    this.persist();
    this.requestRender();
  };

  /** Test version: the prepared server path runs locally; nothing is sent, stored or mailed. */
  async showTestReport() {
    const { composeTestReport } = await import("../../lib/quickscanTest237");
    const result = composeTestReport(this.bank.activeAnswers(this.answers));
    if (!result.ok) {
      this.stage = "questions";
      this.testError = result.status === 409 ? "" : "Niet alle vragen zijn beantwoord. Vul de openstaande vragen in.";
      this.currentId = this.questions.find((item) => this.bank.activeAnswers(this.answers)[item.id] === undefined)?.id ?? this.currentId;
    } else {
      this.testError = "";
      await this.loadReportView();
      this.report = result.report as never;
      this.meta = result.meta;
      this.stage = "report";
      sessionStorage.removeItem(this.sessionKey);
    }
    this.setRobots(true);
    this.requestRender();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  back = () => {
    if (this.acuteSafety.blocked) return;
    const pos = this.questionIndex;
    if (pos <= 0) {
      this.stage = "intro";
      this.answers = {};
      this.currentId = null;
      this.catchUp = false;
      sessionStorage.removeItem(this.sessionKey);
      this.setRobots(false);
    } else this.currentId = this.questions[pos - 1].id;
    this.persist();
    this.requestRender();
  };

  async submitLead(event: SubmitEvent) {
    event.preventDefault();
    if (this.testVersion) return;
    if (this.acuteSafety.blocked) { this.stage = "questions"; this.requestRender(); return; }
    const form = event.currentTarget as HTMLFormElement;
    const values = Object.fromEntries(new FormData(form).entries());
    const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]');
    const submitLabel = submit?.querySelector<HTMLElement>(".quickscan-action__label");
    const status = form.querySelector<HTMLElement>("[data-quickscan-error]");
    if (submit) {
      submit.disabled = true;
      if (submitLabel) submitLabel.textContent = "Rapport wordt opgemaakt…";
    }
    if (status) status.textContent = "";
    this.track("quickscan_lead_submit_attempt");
    try {
      const { data, error } = await supabase.functions.invoke("quickscan-submit", {
        body: {
          ...values,
          answers: this.bank.activeAnswers(this.answers),
          marketingConsent: form.querySelector<HTMLInputElement>('[name="marketingConsent"]')?.checked ?? false,
          startedAt: this.startedAt,
          questionVersion: QUESTION_VERSION,
        },
      });
      if (error) {
        const response = (error as { context?: Response }).context;
        if (response?.status === 409) {
          const body = await response.json().catch(() => ({}));
          if (body.code === SAFETY_ERROR_CODE) { this.stage = "questions"; this.requestRender(); return; }
        }
        if (response?.status === 429) {
          const body = await response.json().catch(() => ({}));
          throw new Error(rateLimitMessage(body?.retryAt));
        }
      }
      if (error || !data?.ok) throw new Error(data?.error ?? "Er ging iets mis. Probeer het later opnieuw.");
      await this.loadReportView();
      this.report = data.report;
      this.meta = data.report.meta;
      this.deliveryStatus = data.deliveryStatus ?? "unconfirmed";
      this.stage = "report";
      this.setRobots(true);
      sessionStorage.removeItem(this.sessionKey);
      this.track("quickscan_lead_saved");
      this.track("quickscan_report_generated");
      this.track("quickscan_report_view");
      this.requestRender();
      await this.rendered;
      if (this.report?.v23) {
        const recommendation = this.report.v23.recommendation;
        const payload = { item_id: recommendation.productId ?? "none", reason_code: recommendation.reasonCode };
        this.track("quickscan_recommendation_shown", payload);
        const element = this.shadowRoot?.querySelector(".report-recommendation");
        if (element && typeof IntersectionObserver !== "undefined") {
          this.recommendationObserver = new IntersectionObserver((entries, observer) => {
            if (entries.some((entry) => entry.isIntersecting)) {
              this.track("quickscan_recommendation_view", payload);
              observer.disconnect();
            }
          }, { threshold: 0.4 });
          this.recommendationObserver.observe(element);
        }
      }
    } catch (error) {
      if (status) status.textContent = error instanceof Error ? error.message : "Er kon geen verbinding gemaakt worden. Controleer uw internetverbinding en probeer opnieuw.";
      if (submit) {
        submit.disabled = false;
        if (submitLabel) submitLabel.textContent = "Toon mijn volledige rapport";
      }
    }
  }

  async downloadPdf() {
    return this.reportPdfAction(false);
  }

  async openPdf() {
    return this.reportPdfAction(true);
  }

  async reportPdfAction(open: boolean) {
    if (this.pdfBusy) return;
    this.pdfBusy = true;
    this.pdfMessage = "Uw PDF wordt opgemaakt…";
    this.pdfError = "";
    this.requestRender();
    const status = this.shadowRoot?.querySelector<HTMLElement>("[data-pdf-error]");
    if (status) status.textContent = "";
    try {
      const report = this.report, meta = this.meta;
      if (!report || !meta) throw new Error("Rapportgegevens ontbreken.");
      const build = async () => {
        const { buildReportPdf } = await import("../../lib/quickscanPdf");
        return buildReportPdf(report, meta);
      };
      const filename = `DIMAC-Quickscan-${meta.reportNumber}.pdf`;
      if (open) {
        const result = await openReportPdf(build, filename);
        this.pdfMessage = result === "downloaded"
          ? "Uw PDF is gedownload. Open het bestand om af te drukken."
          : "Uw PDF is geopend in een nieuw tabblad.";
        if (result === "downloaded") this.track("quickscan_report_download");
      } else {
        downloadBlob(await build(), filename);
        this.pdfMessage = "";
        this.track("quickscan_report_download");
      }
    } catch (error) {
      console.error("Quickscan PDF download failed.", error);
      this.pdfMessage = "";
      this.pdfError = "Uw PDF kon niet worden gemaakt. Uw rapport blijft hieronder beschikbaar.";
      if (status) status.textContent = this.pdfError;
    } finally {
      this.pdfBusy = false;
      this.requestRender();
    }
  }

  render() {
    const acute = this.acuteSafety;
    // Fail closed on new result/form access; stored historical reports remain readable.
    if (acute.blocked && !(this.stage === "report" && this.report)) this.stage = "questions";
    const questions = this.questions;
    const q = questions[this.questionIndex];
    const answers = this.bank.activeAnswers(this.answers);
    const report = !this.testVersion && (this.stage === "preview" || this.stage === "form") ? buildReport(answers) : null;
    const test = this.testVersion;
    const qn = this.bank;
    const help = q ? qn.questionHelp(q, answers) : undefined;
    const source = q?.source?.(answers);
    const options = q ? qn.questionOptions(q, answers) : [];
    const optionButton = (option: { id: string; label: string }) => {
      const value = answers[q!.id];
      const selected = Array.isArray(value) ? value.includes(option.id) : value === option.id;
      return html`<button type="button" role=${q!.multi ? "checkbox" : "radio"} class="answer ${selected ? "is-selected" : ""}" aria-checked=${String(selected)} @click=${() => this.select(option.id)}><span>${option.label}</span>${selected ? html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"></path></svg>` : ""}</button>`;
    };
    const yearValue = q && typeof answers[q.id] === "string" && /^\d{4}$/.test(answers[q.id] as string) ? answers[q.id] as string : "";
    const yearRange = q?.input === "year" ? (q.yearRange ? q.yearRange(answers) : [1500, new Date().getFullYear()]) : null;
    const lengthValue = q && typeof answers[q.id] === "string" && LENGTH.test(answers[q.id] as string) ? answers[q.id] as string : "";
    // What the visitor typed stays in the field while it is not (yet) a valid answer, with a plain explanation.
    const draft = q && this.typedDraft?.id === q.id && answers[q.id] === undefined ? this.typedDraft.raw : "";
    const typedInvalid = Boolean(q?.input && draft && !(q.input === "year" ? yearValue : lengthValue));
    const testBanner = test ? html`<aside class="test-version" role="note"><strong>Testversie</strong><span>Nieuwe vragenlijst en nieuw rapport, nog niet in gebruik. U vult geen persoonsgegevens in; er wordt niets opgeslagen of verzonden. <a href="/woningscan/quickscan">Naar de gewone Quickscan</a></span></aside>` : "";
    if (test && !this.ready) return html`${testBanner}<section class="quickscan-intro"><div class="container container--narrow"><p role="status">De testversie wordt geladen…</p></div></section>`;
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
      ${testBanner}
      ${this.stage === "intro" ? html`
        <section class="quickscan-intro"><div class="container container--narrow"><span class="eyebrow">Gratis DIMAC Quickscan</span><h1>Hoe staat uw woning ervoor?</h1><p class="lead">Ontdek welke onderdelen van uw woning extra aandacht verdienen.</p><div class="quickscan-intro__copy"><p>Een woning kopen of renoveren? Niet elk aandachtspunt is meteen zichtbaar en niet elke veroudering betekent dat iets vervangen moet worden.</p><p>Beantwoord enkele gerichte vragen over uw woning en ontdek waar mogelijke renovatieprioriteiten liggen.</p><p>U ontvangt een persoonlijke renovatiebarometer en praktische aanbevelingen, afgestemd op uw antwoorden.</p></div><button class="button" @click=${this.start}>${test ? "Start de testversie" : "Start mijn gratis Quickscan"} <span>→</span></button><small>Gratis · Circa 5 minuten · Persoonlijk rapport</small><small>${test ? "In deze testversie ziet u het testresultaat meteen, zonder contactgegevens. De invultijd is indicatief." : "Voor het volledige rapport vragen we na de vragenlijst uw naam, e-mailadres en gemeente. De invultijd is indicatief."}</small></div></section>
        <section class="quickscan-benefits"><div class="container quickscan-benefits__grid">${[
          ["Inzicht in uw woning", "Een eerste indicatie van mogelijke renovatieaandachtspunten."],
          ["Persoonlijke renovatiebarometer", "Een helder overzicht van de signalen die u zelf aangeeft."],
          ["Praktische aanbevelingen", "Welke onderdelen verdienen verdere beoordeling en welke renovaties bekijkt u best samen?"],
        ].map(([title, text]) => html`<article><h2>${title}</h2><p>${text}</p></article>`)}</div></section>
        <section class="quickscan-limits"><div class="container container--narrow"><p>De Quickscan is een eerste analyse op basis van uw antwoorden en vervangt geen inspectie ter plaatse.</p><p>Vanuit Diest actief in Limburg en Vlaams-Brabant. Wilt u meteen een inspectie ter plaatse? <a href="/woningscan#pakketten">Bekijk Woningscan en Woningscan Plus</a>.</p></div></section>
      ` : ""}
      ${this.stage === "questions" && q ? html`
        <section class="quickscan-step"><div class="container container--narrow">
          <ol class="step-indicator" aria-label="Voortgang">${qn.stepTitles.map((title, index) => html`<li class=${q.step === index + 1 ? "is-current" : q.step > index + 1 ? "is-done" : ""} aria-current=${q.step === index + 1 ? "step" : "false"}><span></span><small>${title}</small></li>`)}</ol>
          ${this.catchUp ? html`<p class="notice" role="status">Door uw latere antwoorden zijn enkele eerdere vragen nu relevant. Beantwoord ze nog, daarna ziet u uw resultaat.</p>` : ""}
          ${this.testError ? html`<p class="notice notice--warning" role="alert">${this.testError}</p>` : ""}
          <p class="quickscan-step__label">Stap ${q.step} van 4 — ${qn.stepTitle(q.step, answers)}</p><h1>${qn.questionText(q, answers)}</h1>${help || source ? html`<p class="quickscan-step__help">${help ?? ""}${source ? html` <a href=${source.url} target="_blank" rel="noopener noreferrer">Bron: ${source.label}</a>` : ""}</p>` : ""}
          ${safetyBlock(this.answers)}
          ${acute.blocked ? ["Q41", "Q42", "Q43"].map(id => qn.map[id]).filter(item => item && item.id !== q?.id && this.answers[item.id] !== undefined).map(item => html`<div class="acute-correction"><h3>${qn.questionText(item, answers)}</h3><div class="answer-grid" role="radiogroup" aria-label=${qn.questionText(item, answers)}>${qn.questionOptions(item, answers).map(option => html`<button type="button" class="answer ${this.answers[item.id] === option.id ? "is-selected" : ""}" role="radio" aria-checked=${String(this.answers[item.id] === option.id)} @click=${() => this.selectAnswer(item, option.id)}>${option.label}</button>`)}</div></div>`) : ""}
          ${!acute.blocked ? wizardSafety(safetyFlags(answers)) : ""}
          ${yearRange ? html`<label class="field year-field"><span>Jaartal</span><input type="number" inputmode="numeric" min=${yearRange[0]} max=${yearRange[1]} step="1" placeholder="bv. ${Math.min(yearRange[1], Math.max(yearRange[0], 1975))}" .value=${yearValue || draft} @input=${(event: Event) => this.setYear(q, (event.currentTarget as HTMLInputElement).value.trim())} /><small class=${typedInvalid ? "is-invalid" : ""} role=${typedInvalid ? "alert" : "note"}>${typedInvalid ? `Vul een jaartal in tussen ${yearRange[0]} en ${yearRange[1]}.` : `Tussen ${yearRange[0]} en ${yearRange[1]}, of kies hieronder.`}</small></label>` : ""}
          ${q.input === "decimal" ? html`<label class="field year-field"><span>Afmeting in meter</span><input type="text" inputmode="decimal" autocomplete="off" maxlength="6" placeholder="bv. 6,5" .value=${lengthValue || draft} @input=${(event: Event) => this.setLength(q, (event.currentTarget as HTMLInputElement).value.trim())} /><small class=${typedInvalid ? "is-invalid" : ""} role=${typedInvalid ? "alert" : "note"}>${typedInvalid ? "Vul een getal in tussen 0,1 en 200, bijvoorbeeld 6 of 6,5." : "In meter, bijvoorbeeld 6 of 6,5. Of kies hieronder."}</small></label>` : ""}
          ${q.groups ? q.groups.map((group) => { const items = options.filter((option) => group.ids.includes(option.id)); return items.length ? html`<fieldset class="answer-group"><legend>${group.title}</legend><div class="answer-grid" role="group" aria-label=${group.title}>${repeat(items, (option) => option.id, optionButton)}</div></fieldset>` : ""; })
            : html`<div class="answer-grid" role=${q.multi ? "group" : "radiogroup"} aria-label=${qn.questionText(q, answers)}>${repeat(options, (option) => option.id, optionButton)}</div>`}
          <div class="quickscan-step__actions"><button class="button quickscan-step__back" ?disabled=${acute.blocked} @click=${this.back}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5m7-7-7 7 7 7"></path></svg>Vorige</button><div>${q.optional && !q.safety ? html`<button class="button button--outline" ?disabled=${acute.blocked} @click=${this.skip}>Overslaan</button>` : ""}<button class="button" ?disabled=${acute.blocked || answers[q.id] === undefined || (answers[q.id] === SKIP && !(q.optional && !q.safety))} @click=${this.advance}>Volgende<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14m-7-7 7 7-7 7"></path></svg></button></div></div>
          ${q.optional && !q.safety ? html`<p class="quickscan-step__optional">Optionele vraag. Overslaan telt als ontbrekende informatie.</p>` : ""}
          <p class="quickscan-step__note">Het aantal vragen past zich aan uw antwoorden aan.</p>
        </div></section>
      ` : ""}
      ${this.stage === "preview" && report ? html`
        <section class="quickscan-preview"><div class="container container--narrow"><span class="eyebrow">Gratis DIMAC Quickscan</span><h1>Uw eerste resultaten zijn klaar.</h1>
          ${wizardSafety(safetyFlags(answers))}
          <div class="barometer"><div class="report-barometer__scale" role="img" aria-label=${`Renovatiebarometer: ${report.category.label}`}>${CATEGORIES.map((category, index) => html`<div class=${report.level === index ? "is-current" : ""}><span></span><small>${category.label}</small></div>`)}</div><h2>${report.category.label}</h2><p>${report.category.text}</p><p class="barometer__note">De barometer geeft de signalen weer die u zelf opgeeft, niet een bewezen renovatienoodzaak.</p></div>
          <div class="quickscan-preview__summary"><p class="quickscan-preview__headline">${report.preview.headline}</p><p>${report.preview.nuance}</p></div>
          <p class="quickscan-preview__description">Uw volledige woninganalyse bevat een overzicht van de relevante aandachtspunten, ontbrekende informatie en praktische renovatieaanbevelingen.</p>
          <div class="button-row quickscan-preview__actions"><button class="button quickscan-action--large" @click=${() => { this.stage = "form"; this.requestRender(); this.track("quickscan_lead_form_view"); }}>Ontvang mijn volledige gratis rapport<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14m-7-7 7 7-7 7"></path></svg></button><button class="button quickscan-action--ghost" @click=${() => { this.stage = "questions"; this.currentId = questions[questions.length - 1]?.id ?? null; this.requestRender(); }}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5m7-7-7 7 7 7"></path></svg>Antwoorden aanpassen</button></div>
        </div></section>
      ` : ""}
      ${this.stage === "form" ? html`
        <section class="section quickscan-result quickscan-lead"><div class="container container--narrow"><span class="eyebrow">Uw persoonlijke woninganalyse is klaar.</span><h1>Ontvang uw persoonlijk woningrapport</h1><p>Vul uw gegevens in en bekijk meteen uw volledige gratis DIMAC Quickscan-rapport online. U kunt het rapport ook als PDF downloaden.</p>
          <form class="form-grid" @submit=${(event: SubmitEvent) => this.submitLead(event)}>
            <label class="field"><span>Voornaam *</span><input name="firstName" required autocomplete="given-name" maxlength="80" pattern=".*\\S.*" title="Vul uw voornaam in." /></label><label class="field"><span>Achternaam *</span><input name="lastName" required autocomplete="family-name" maxlength="80" pattern=".*\\S.*" title="Vul uw achternaam in." /></label>
            <label class="field field--wide"><span>E-mailadres *</span><input type="email" name="email" required autocomplete="email" maxlength="255" pattern="[^@\\s]+@[^@\\s]+\\.[^@\\s]+" title="Vul een geldig e-mailadres in." /></label><label class="field"><span>Gemeente of postcode *</span><input name="municipality" required minlength="2" maxlength="100" pattern=".*\\S.*" title="Vul uw gemeente of postcode in." /></label><label class="field"><span>Telefoonnummer <small class="field-hint">Optioneel</small></span><input type="tel" name="phone" autocomplete="tel" maxlength="30" pattern="[0-9\\+\\.\\(\\)\\/\\s\\-]*" title="Gebruik alleen cijfers en telefoonleestekens." /></label>
            <label class="sr-only">Website<input name="website" tabindex="-1" autocomplete="off" /></label>
            <p class="privacy-note field--wide">Wij gebruiken uw gegevens om uw persoonlijke woningrapport op te maken, te bewaren en beschikbaar te stellen. Uw rapport wordt ook als PDF per e-mail aangevraagd. Lees onze <a href="/privacy">privacyverklaring</a>. Voor deze gratis dienst gelden de <a href="/algemene-voorwaarden#quickscan">Quickscan-voorwaarden</a>.</p>
            <label class="consent field--wide"><input type="checkbox" name="marketingConsent" /><span>Ja, uitsluitend DIMAC mag mij vrijblijvend contacteren per e-mail of telefoon over mijn renovatieplannen en passende DIMAC-diensten. Dit is vrijwillig en niet nodig om uw rapport te ontvangen. U kunt uw toestemming op elk moment intrekken via ${COMPANY.email}.</span></label>
            <p class="form-status form-status--error field--wide" data-quickscan-error role="alert"></p>
            <div class="field--wide button-row"><button class="button quickscan-action--large" type="submit"><span class="quickscan-action__label">Toon mijn volledige rapport</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14m-7-7 7 7-7 7"></path></svg></button><button class="button quickscan-action--ghost" type="button" @click=${() => { this.stage = "preview"; this.requestRender(); }}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5m7-7-7 7 7 7"></path></svg>Terug</button></div>
          </form>
        </div></section>
      ` : ""}
      ${this.stage === "report" && savedReport && reportMeta ? html`
        <section class="section quickscan-result quickscan-report"><div class="container container--report"><span class="eyebrow">DIMAC Quickscan · ${test ? "Testresultaat" : `Rapport ${reportMeta.reportNumber}`}</span><h1>${test ? "Uw testresultaat is klaar." : "Uw woningrapport is klaar."}</h1><p class="quickscan-report__meta">${test ? "Fictief rapport op basis van uw testantwoorden" : `${reportMeta.name} · ${reportMeta.municipality}`} · ${new Date(reportMeta.date).toLocaleDateString("nl-BE")}</p>
          <p class="quickscan-report__delivery" role="status">${test ? "Dit testresultaat is niet opgeslagen en niet per e-mail verzonden." : deliveryMessage}</p>
          <div class="button-row no-print"><button class="button" ?disabled=${this.pdfBusy} @click=${() => this.downloadPdf()}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"></path></svg>Download mijn PDF</button><button class="button button--outline" ?disabled=${this.pdfBusy} @click=${() => this.openPdf()}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-4a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3v4a2 2 0 0 1-2 2h-2M6 14h12v7H6z"></path></svg>PDF openen en afdrukken</button><button class="button quickscan-action--ghost" ?disabled=${this.pdfBusy} @click=${this.restart}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5"></path></svg>Nieuwe Quickscan</button></div><p class="form-status" data-pdf-status role="status">${this.pdfMessage}</p><p class="form-status form-status--error" data-pdf-error role="alert">${this.pdfError}</p>
          <div class="report-view">${this.reportView ? this.reportView(savedReport, reportMeta.reportNumber) : ""}</div>
        </div></section>
      ` : ""}
    `;
  }
}


