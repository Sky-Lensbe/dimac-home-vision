import { ALLOW_INDEXING, COMPANY } from "../../lib/constants";
import { supabase } from "../../integrations/supabase/client";
import { track } from "../../lib/analytics";
import { CATEGORIES, SAFETY_TEXT, SKIP, STEP_TITLES, activeAnswers, buildReport, isComplete, questionOptions, questionText, safetyFlags, stepTitle, visibleQuestions, type Answers, type QuickscanReport, type Question } from "../../lib/quickscan";
import { readSaved, SESSION_KEY } from "../../lib/quickscanSession";
import { downloadBlob } from "../../lib/downloadBlob";
import type { ReportMeta } from "../../lib/quickscanPdf";
import type { QuickscanReport23 } from "../../lib/quickscanReport";
import { QuickscanElement, customElement, html, repeat } from "../shared";
import { reportView } from "../quickscan-report";
import { ageQuestions, applySharedAge, changeHeatingSelection, questionScreens, screenComplete } from "../quickscan-screens";

@customElement("dimac-quickscan")
class DimacQuickscan extends QuickscanElement {
  stage: "intro" | "questions" | "review" | "preview" | "form" | "report" = "intro";
  answers: Answers = {};
  currentId: string | null = null;
  catchUp = false;
  returnToReview = false;
  startedAt = 0;
  report: (QuickscanReport & { meta: ReportMeta } & Partial<Pick<QuickscanReport23, "v23" | "v232" | "v233" | "v234">>) | null = null;
  meta: ReportMeta | null = null;
  deliveryStatus = "unconfirmed";
  recommendationObserver?: IntersectionObserver;

  get questions(): Question[] {
    return visibleQuestions(activeAnswers(this.answers));
  }

  get questionIndex(): number {
    return this.currentId ? this.questions.findIndex((item) => item.id === this.currentId) : 0;
  }

  get screens() {
    return questionScreens(this.questions);
  }

  get screen() {
    return this.screens.find((screen) => screen.questions.some((question) => question.id === this.currentId)) ?? this.screens[0];
  }

  firstRender() {
    this.setRobots(false);
    track("quickscan_view", { page_type: "quickscan" });
    const saved = readSaved(sessionStorage);
    if (saved && saved.stage !== "intro" && saved.stage !== "report") {
      this.answers = activeAnswers(saved.answers ?? {});
      const list = this.questions;
      this.currentId = list.find((question) => question.id === saved.currentId)?.id
        ?? list[Math.min(saved.index ?? 0, Math.max(0, list.length - 1))]?.id ?? null;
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
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({
      stage: this.stage,
      answers: activeAnswers(this.answers),
      index: Math.max(0, this.questionIndex),
      currentId: this.currentId,
      startedAt: this.startedAt,
    }));
  }

  start = () => {
    this.answers = {};
    this.currentId = null;
    this.catchUp = false;
    this.returnToReview = false;
    this.startedAt = Date.now();
    this.stage = "questions";
    this.setRobots(true);
    this.persist();
    this.requestRender();
    track("quickscan_start");
  };

  restart = () => {
    this.recommendationObserver?.disconnect();
    this.answers = {};
    this.currentId = null;
    this.catchUp = false;
    this.returnToReview = false;
    this.report = null;
    this.meta = null;
    this.stage = "intro";
    sessionStorage.removeItem(SESSION_KEY);
    this.setRobots(false);
    this.requestRender();
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  select = (value: string, questionId = this.questions[this.questionIndex]?.id) => {
    const q = this.questions.find((question) => question.id === questionId);
    if (!q) return;
    const screenId = this.screen?.id;
    const current = activeAnswers(this.answers);
    if (!q.multi) {
      if (value !== SKIP && !questionOptions(q, current).some((option) => option.id === value)) return;
      if (value === SKIP && (!q.optional || q.safety)) return;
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
    if (q.id === "H01" || q.id === "H01B") this.answers = changeHeatingSelection(current, this.answers);
    this.answers = activeAnswers(this.answers);
    if (!this.questions.some((question) => question.id === this.currentId)) {
      this.currentId = this.screens.find((screen) => screen.id === screenId)?.questions[0].id ?? this.currentId;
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
    const screen = this.screen;
    if (!screen || !screenComplete(screen, this.answers)) return;
    const answers = activeAnswers(this.answers);
    const screens = questionScreens(visibleQuestions(answers));
    const position = screens.findIndex((item) => item.id === screen.id);
    const next = this.catchUp
      ? screens.find((item) => !screenComplete(item, answers))
      : screens.find((item, index) => index > position && !screenComplete(item, answers));
    if (this.returnToReview) {
      this.returnToReview = false;
      this.stage = "review";
    } else if (next) {
      if (next.questions[0].step !== screen.questions[0].step) track("quickscan_step_complete", { item_id: String(screen.questions[0].step) });
      this.currentId = next.questions[0].id;
    } else {
      const firstMissing = screens.find((item) => !screenComplete(item, answers));
      if (firstMissing) {
        this.catchUp = true;
        this.currentId = firstMissing.questions[0].id;
      } else {
        this.catchUp = false;
        this.stage = "review";
        this.setRobots(true);
      }
    }
    this.persist();
    this.requestRender();
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  back = () => {
    if (this.returnToReview) {
      this.returnToReview = false;
      this.stage = "review";
      this.persist();
      this.requestRender();
      return;
    }
    const pos = this.screens.findIndex((screen) => screen.id === this.screen?.id);
    if (pos <= 0) {
      this.stage = "intro";
      this.answers = {};
      this.currentId = null;
      this.catchUp = false;
      sessionStorage.removeItem(SESSION_KEY);
      this.setRobots(false);
    } else this.currentId = this.screens[pos - 1].questions[0].id;
    this.persist();
    this.requestRender();
  };

  reviewAnswers = () => {
    this.stage = "review";
    this.persist();
    this.requestRender();
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  editQuestion = (id: string) => {
    if (!this.questions.some((question) => question.id === id)) return;
    this.currentId = id;
    this.stage = "questions";
    this.catchUp = false;
    this.returnToReview = true;
    this.persist();
    this.requestRender();
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  finishReview = () => {
    if (!isComplete(this.answers)) {
      this.currentId = this.questions.find((question) => activeAnswers(this.answers)[question.id] === undefined)?.id ?? null;
      this.catchUp = true;
      this.returnToReview = false;
      this.stage = "questions";
    } else {
      this.stage = "preview";
      track("quickscan_result_preview");
    }
    this.persist();
    this.requestRender();
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  sharedAge = (value: string) => {
    const screen = this.screen;
    if (!screen) return;
    this.answers = applySharedAge(activeAnswers(this.answers), ageQuestions(screen), value);
    this.persist();
    this.requestRender();
  };

  answerLabel(question: Question, answers: Answers) {
    const value = answers[question.id];
    if (value === undefined) return "Nog niet ingevuld";
    if (value === SKIP) return "Overgeslagen";
    const selected = Array.isArray(value) ? value : [value];
    return questionOptions(question, answers).filter((option) => selected.includes(option.id)).map((option) => option.label).join(", ");
  }

  renderQuestion(question: Question, answers: Answers, sharedAge = false) {
    const text = questionText(question, answers);
    const field = html`<fieldset class="quickscan-field">
      <legend>${text}${question.optional && !question.safety ? html`<small>Optioneel</small>` : ""}</legend>
      ${question.help ? html`<p class="quickscan-step__help">${question.help}</p>` : ""}
      ${question.multi ? html`<div class="answer-grid" role="group" aria-label=${text}>
        ${this.renderOptions(question, answers)}
      </div>` : html`<select aria-label=${text} @change=${(event: Event) => this.select((event.currentTarget as HTMLSelectElement).value, question.id)}>
        <option value="" disabled .selected=${answers[question.id] === undefined}>Maak een keuze</option>
        ${questionOptions(question, answers).map((option) => html`<option value=${option.id} .selected=${answers[question.id] === option.id}>${option.label}</option>`)}
        ${question.optional && !question.safety ? html`<option value=${SKIP} .selected=${answers[question.id] === SKIP}>Overslaan — ontbrekende informatie</option>` : ""}
      </select>`}
    </fieldset>`;
    return sharedAge ? html`<details class="quickscan-age" ?open=${answers[question.id] === undefined}>
      <summary><span>${text}<strong>${this.answerLabel(question, answers)}</strong></span><span>Apart aanpassen</span></summary>${field}
    </details>` : field;
  }

  renderOptions(question: Question, answers: Answers) {
    return repeat(questionOptions(question, answers), (option) => option.id, (option) => {
      const value = answers[question.id];
      const selected = Array.isArray(value) ? value.includes(option.id) : value === option.id;
      return html`<button type="button" role=${question.multi ? "checkbox" : "radio"} class="answer ${selected ? "is-selected" : ""}" aria-checked=${String(selected)} @click=${() => this.select(option.id, question.id)}><span>${option.label}</span>${selected ? html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"></path></svg>` : ""}</button>`;
    });
  }

  async submitLead(event: SubmitEvent) {
    event.preventDefault();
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
      await this.rendered;
      if (this.report?.v23) {
        const recommendation = this.report.v23.recommendation;
        const payload = { item_id: recommendation.productId ?? "none", reason_code: recommendation.reasonCode };
        track("quickscan_recommendation_shown", payload);
        const element = this.shadowRoot?.querySelector(".report-recommendation");
        if (element && typeof IntersectionObserver !== "undefined") {
          this.recommendationObserver = new IntersectionObserver((entries, observer) => {
            if (entries.some((entry) => entry.isIntersecting)) {
              track("quickscan_recommendation_view", payload);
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
    const status = this.shadowRoot?.querySelector<HTMLElement>("[data-pdf-error]");
    if (status) status.textContent = "";
    try {
      if (!this.report || !this.meta) throw new Error("Rapportgegevens ontbreken.");
      const { buildReportPdf } = await import("../../lib/quickscanPdf");
      const blob = await buildReportPdf(this.report, this.meta);
      downloadBlob(blob, `DIMAC-Quickscan-${this.meta.reportNumber}.pdf`);
      track("quickscan_report_download");
    } catch (error) {
      console.error("Quickscan PDF download failed.", error);
      if (status) status.textContent = "Uw PDF kon niet worden gemaakt. Uw rapport blijft hieronder beschikbaar.";
    }
  }

  render() {
    const screen = this.screen;
    const q = screen?.questions[0];
    const grouped = Boolean(screen && screen.questions.length > 1);
    const ages = screen ? ageQuestions(screen) : [];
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
          <ol class="step-indicator" aria-label="Voortgang">${STEP_TITLES.map((title, index) => html`<li class=${q.step === index + 1 ? "is-current" : q.step > index + 1 ? "is-done" : ""} aria-current=${q.step === index + 1 ? "step" : "false"}><span></span><small>${title}</small></li>`)}</ol>
          ${this.catchUp ? html`<p class="notice" role="status">Door uw latere antwoorden zijn enkele eerdere vragen nu relevant. Beantwoord ze nog, daarna ziet u uw resultaat.</p>` : ""}
          <p class="quickscan-step__label">Stap ${q.step} van 4 — ${stepTitle(q.step, answers)}</p><h1>${grouped ? screen?.title : questionText(q, answers)}</h1>
          ${grouped && screen ? html`<p class="quickscan-step__help">Vul de relevante onderdelen samen in. U kunt ieder antwoord afzonderlijk aanpassen.</p>
            <div class="quickscan-fields">${screen.questions.map((question) => html`
              ${ages.length > 1 && question.id === ages[0].id ? html`<label class="quickscan-shared-age"><span>Dezelfde leeftijd voor deze ${screen.id === "verwarming" ? "toestellen" : "onderdelen"}</span>
                <select aria-label="Dezelfde leeftijd voor alle onderdelen" @change=${(event: Event) => { const select = event.currentTarget as HTMLSelectElement; this.sharedAge(select.value); select.value = ""; }}>
                  <option value="" disabled>Kies een leeftijd om samen in te vullen</option>
                  ${questionOptions(ages[0], answers).map((option) => html`<option value=${option.id}>${option.label}</option>`)}
                </select><small>Dit vult de leeftijden hieronder in. Via “Apart aanpassen” kunt u afwijken.</small></label>` : ""}
              ${this.renderQuestion(question, answers, ages.length > 1 && ages.some((age) => age.id === question.id))}
            `)}</div>` : html`${q.help ? html`<p class="quickscan-step__help">${q.help}</p>` : ""}
            <div class="answer-grid" role=${q.multi ? "group" : "radiogroup"} aria-label=${questionText(q, answers)}>${this.renderOptions(q, answers)}</div>`}
          ${safetyFlags(answers).length ? html`<div class="report-safety" role="alert">${safetyFlags(answers).map((id) => html`<article><strong>${SAFETY_TEXT[id].title}</strong><p>${SAFETY_TEXT[id].text}</p></article>`)}</div>` : ""}
          <div class="quickscan-step__actions"><button class="button quickscan-step__back" @click=${this.back}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5m7-7-7 7 7 7"></path></svg>${this.returnToReview ? "Overzicht" : "Vorige"}</button><div>${!grouped && q.optional && !q.safety ? html`<button class="button button--outline" @click=${this.skip}>Overslaan</button>` : ""}<button class="button" ?disabled=${!screen || !screenComplete(screen, answers)} @click=${this.advance}>${this.returnToReview ? "Bewaren en terug" : "Volgende"}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14m-7-7 7 7-7 7"></path></svg></button></div></div>
          ${!grouped && q.optional && !q.safety ? html`<p class="quickscan-step__optional">Optionele vraag. Overslaan telt als ontbrekende informatie.</p>` : ""}
          <p class="quickscan-step__note">Het aantal vragen past zich aan uw antwoorden aan.</p>
        </div></section>
      ` : ""}
      ${this.stage === "review" ? html`<section class="quickscan-review"><div class="container container--narrow">
        <span class="eyebrow">Uw antwoorden</span><h1>Controleer uw woningprofiel.</h1>
        <p>Pas een onderdeel rechtstreeks aan, zonder de hele vragenlijst opnieuw te doorlopen.</p>
        ${!isComplete(answers) ? html`<p class="notice" role="status">Door uw wijzigingen zijn nog enkele antwoorden nodig. Vul deze aan voordat u het resultaat bekijkt.</p>` : ""}
        ${safetyFlags(answers).length ? html`<div class="report-safety" role="alert">${safetyFlags(answers).map((id) => html`<article><strong>${SAFETY_TEXT[id].title}</strong><p>${SAFETY_TEXT[id].text}</p></article>`)}</div>` : ""}
        ${this.screens.map((item) => html`<section class="quickscan-review-group">
          <h2>${item.title ?? questionText(item.questions[0], answers)}</h2><dl>${item.questions.map((question) => html`<div>
            <dt>${questionText(question, answers)}</dt><dd>${this.answerLabel(question, answers)}</dd>
            <button class="text-link" @click=${() => this.editQuestion(question.id)} aria-label=${`${questionText(question, answers)} aanpassen`}>Aanpassen</button>
          </div>`)}</dl>
        </section>`)}
        <button class="button" @click=${this.finishReview}>${isComplete(answers) ? "Bekijk mijn eerste resultaat" : "Vul ontbrekende antwoorden aan"}</button>
      </div></section>` : ""}
      ${this.stage === "preview" && report ? html`
        <section class="quickscan-preview"><div class="container container--narrow"><span class="eyebrow">Gratis DIMAC Quickscan</span><h1>Uw eerste resultaten zijn klaar.</h1>
          ${safetyFlags(answers).length ? html`<div class="report-safety" role="alert">${safetyFlags(answers).map((id) => html`<article><strong>${SAFETY_TEXT[id].title}</strong><p>${SAFETY_TEXT[id].text}</p></article>`)}</div>` : ""}
          <div class="barometer"><div class="report-barometer__scale" role="img" aria-label=${`Renovatiebarometer: ${report.category.label}`}>${CATEGORIES.map((category, index) => html`<div class=${report.level === index ? "is-current" : ""}><span></span><small>${category.label}</small></div>`)}</div><h2>${report.category.label}</h2><p>${report.category.text}</p><p class="barometer__note">De barometer geeft de signalen weer die u zelf opgeeft, niet een bewezen renovatienoodzaak.</p></div>
          <div class="quickscan-preview__summary"><p class="quickscan-preview__headline">${report.preview.headline}</p><p>${report.preview.nuance}</p></div>
          <p class="quickscan-preview__description">Uw volledige woninganalyse bevat een overzicht van de relevante aandachtspunten, ontbrekende informatie en praktische renovatieaanbevelingen.</p>
          <div class="button-row quickscan-preview__actions"><button class="button quickscan-action--large" @click=${() => { this.stage = "form"; this.requestRender(); track("quickscan_lead_form_view"); }}>Ontvang mijn volledige gratis rapport<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14m-7-7 7 7-7 7"></path></svg></button><button class="button quickscan-action--ghost" @click=${this.reviewAnswers}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5m7-7-7 7 7 7"></path></svg>Antwoorden aanpassen</button></div>
        </div></section>
      ` : ""}
      ${this.stage === "form" ? html`
        <section class="section quickscan-result quickscan-lead"><div class="container container--narrow"><span class="eyebrow">Uw persoonlijke woninganalyse is klaar.</span><h1>Ontvang uw persoonlijk woningrapport</h1><p>Vul uw gegevens in en bekijk meteen uw volledige gratis DIMAC Quickscan-rapport online. U kunt het rapport ook als PDF downloaden.</p>
          <form class="form-grid" @submit=${(event: SubmitEvent) => this.submitLead(event)}>
            <label class="field"><span>Voornaam *</span><input name="firstName" required autocomplete="given-name" maxlength="80" pattern=".*\\S.*" title="Vul uw voornaam in." /></label><label class="field"><span>Achternaam *</span><input name="lastName" required autocomplete="family-name" maxlength="80" pattern=".*\\S.*" title="Vul uw achternaam in." /></label>
            <label class="field field--wide"><span>E-mailadres *</span><input type="email" name="email" required autocomplete="email" maxlength="255" pattern="[^@\\s]+@[^@\\s]+\\.[^@\\s]+" title="Vul een geldig e-mailadres in." /></label><label class="field"><span>Gemeente of postcode van de woning *</span><input name="municipality" required minlength="2" maxlength="100" pattern=".*\\S.*" title="Vul uw gemeente of postcode in." /></label><label class="field"><span>Telefoonnummer <small class="field-hint">Optioneel</small></span><input type="tel" name="phone" autocomplete="tel" maxlength="30" pattern="[0-9\\+\\.\\(\\)\\/\\s\\-]*" title="Gebruik alleen cijfers en telefoonleestekens." /></label>
            <label class="sr-only">Website<input name="website" tabindex="-1" autocomplete="off" /></label>
            <p class="privacy-note field--wide">Wij gebruiken uw gegevens om uw persoonlijke woningrapport op te maken, te bewaren en beschikbaar te stellen. Uw rapport wordt ook als PDF per e-mail aangevraagd. Lees onze <a href="/privacy">privacyverklaring</a>. Voor deze gratis dienst gelden de <a href="/algemene-voorwaarden#quickscan">Quickscan-voorwaarden</a>.</p>
            <label class="consent field--wide"><input type="checkbox" name="marketingConsent" /><span>Ja, uitsluitend DIMAC mag mij vrijblijvend contacteren per e-mail of telefoon over mijn renovatieplannen en passende DIMAC-diensten. Dit is vrijwillig en niet nodig om uw rapport te ontvangen. U kunt uw toestemming op elk moment intrekken via ${COMPANY.email}.</span></label>
            <p class="form-status form-status--error field--wide" data-quickscan-error role="alert"></p>
            <div class="field--wide button-row"><button class="button quickscan-action--large" type="submit"><span class="quickscan-action__label">Toon mijn volledige rapport</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14m-7-7 7 7-7 7"></path></svg></button><button class="button quickscan-action--ghost" type="button" @click=${() => { this.stage = "preview"; this.requestRender(); }}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5m7-7-7 7 7 7"></path></svg>Terug</button></div>
          </form>
        </div></section>
      ` : ""}
      ${this.stage === "report" && savedReport && reportMeta ? html`
        <section class="section quickscan-result quickscan-report"><div class="container container--report"><span class="eyebrow">DIMAC Quickscan · Rapport ${reportMeta.reportNumber}</span><h1>Uw woningrapport is klaar.</h1><p class="quickscan-report__meta">${reportMeta.name} · ${reportMeta.municipality} · ${new Date(reportMeta.date).toLocaleDateString("nl-BE")}</p>
          <p class="quickscan-report__delivery" role="status">${deliveryMessage}</p>
          <div class="button-row no-print"><button class="button" @click=${() => this.downloadPdf()}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"></path></svg>Download mijn PDF</button><button class="button button--outline" @click=${() => window.print()}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-4a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3v4a2 2 0 0 1-2 2h-2M6 14h12v7H6z"></path></svg>Rapport printen</button><button class="button quickscan-action--ghost" @click=${this.restart}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5"></path></svg>Nieuwe Quickscan</button></div><p class="form-status form-status--error" data-pdf-error role="alert"></p>
          <div class="report-view">${reportView(savedReport, reportMeta.reportNumber)}</div>
        </div></section>
      ` : ""}
    `;
  }
}


