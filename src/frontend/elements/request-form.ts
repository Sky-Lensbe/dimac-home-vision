import { DRONE_OPTION, PHYSICAL_PRODUCTS, VAT_LABEL, formatEuro, getPackage, scanTotal } from "../../data/woningscan";
import { COMPANY } from "../../lib/constants";
import { track } from "../../lib/analytics";
import { OTHER_DOCUMENTS_LIMIT, composeRequestMessage, offersOtherDocuments } from "../../lib/requestMessage";
import { RequestFormElement, customElement, html } from "../shared";

@customElement("dimac-request-form")
class DimacRequestForm extends RequestFormElement {
  requestId = "";
  previousRequest = "";
  startedAt = Date.now();
  formStarted = false;

  firstRender() {
    if (this.getAttribute("type") === "woningscan") this.updateScanSelection();
  }

  updateScanSelection = (event?: Event) => {
    const root = this.shadowRoot;
    const select = root?.querySelector<HTMLInputElement>('[name="packageId"]:checked');
    const drone = root?.querySelector<HTMLInputElement>('[name="drone"]');
    const droneOption = root?.querySelector<HTMLElement>(".scan-selection__drone");
    const total = root?.querySelector<HTMLElement>("[data-scan-total]");
    const emptyChoice = root?.querySelector<HTMLElement>(".scan-selection__empty");
    const submit = root?.querySelector<HTMLButtonElement>('button[type="submit"]');
    if (!drone || !droneOption || !total || !emptyChoice || !submit) return;
    const pkg = getPackage(select?.value);
    droneOption.hidden = !pkg;
    total.hidden = !pkg;
    emptyChoice.hidden = Boolean(pkg);
    if (pkg) total.textContent = `Totaal ${VAT_LABEL}: ${formatEuro(scanTotal(pkg.id, drone.checked))}`;
    // "Andere documenten" belongs to the paid Woningscan and Woningscan Plus only.
    const documents = root?.querySelector<HTMLElement>("[data-other-documents]");
    if (documents) documents.hidden = !offersOtherDocuments("woningscan", pkg?.id);
    submit.disabled = !pkg;
    submit.textContent = pkg ? `${pkg.name} aanvragen — ${formatEuro(scanTotal(pkg.id, drone.checked))} →` : "Kies eerst een Woningscan";
    const parent = this.getRootNode();
    if (parent instanceof ShadowRoot) {
      const otherDrone = parent.querySelector<HTMLInputElement>("[data-scan-drone]");
      if (otherDrone) otherDrone.checked = drone.checked;
      parent.querySelectorAll<HTMLButtonElement>("[data-scan-package]").forEach((button) => {
        const active = button.dataset.scanPackage === pkg?.id;
        const product = getPackage(button.dataset.scanPackage);
        button.setAttribute("aria-pressed", String(active));
        button.textContent = active ? "Gekozen ✓" : `${product?.cta ?? "Kies uw Woningscan"} →`;
        button.closest(".product-card")?.classList.toggle("is-selected", active);
      });
    }
    if (event?.target instanceof HTMLInputElement && event.target.name === "packageId" && pkg) track("woningscan_package_select", { page_type: "woningscan", item_id: pkg.id });
    if (event?.target === drone) track("woningscan_drone_toggle", { page_type: "woningscan", enabled: drone.checked });
  };

  startForm = () => {
    if (this.formStarted) return;
    this.formStarted = true;
    const type = this.getAttribute("type");
    if (type === "woningscan") track("woningscan_request_start", { page_type: "woningscan" });
    else if (type === "renovation") track("renovation_intake_start", { page_type: "totaalrenovaties" });
  };

  async submit(event: SubmitEvent) {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const type = this.getAttribute("type") ?? "contact";
    const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]');
    const status = form.querySelector<HTMLElement>("[data-status]");
    const { otherDocuments, ...values } = Object.fromEntries(new FormData(form).entries());
    const packageId = this.shadowRoot?.querySelector<HTMLInputElement>('[name="packageId"]:checked')?.value || undefined;
    // Listed documents join the existing explanation, labelled; too long is refused in full, never shortened.
    const composed = composeRequestMessage(values.message, offersOtherDocuments(type, packageId) ? otherDocuments : "");
    if (composed.ok === false) {
      if (status) { status.textContent = composed.error; status.className = "form-status form-status--error"; }
      return;
    }
    if (submit) {
      submit.disabled = true;
      submit.textContent = "Bezig met verzenden…";
    }
    if (status) {
      status.textContent = "";
      status.className = "form-status";
    }
    try {
      const request: Record<string, unknown> = {
        ...values,
        message: composed.message,
        type,
        startedAt: this.startedAt,
        website: String(values.website ?? ""),
        drone: this.shadowRoot?.querySelector<HTMLInputElement>('[name="drone"]')?.checked ?? false,
        packageId,
      };
      const params = new URLSearchParams(window.location.search);
      const situation = this.getAttribute("situation") ?? params.get("situatie");
      const reportRef = params.get("rapport");
      request.situation = situation === "kopen" || situation === "renoveren" ? situation : undefined;
      request.reportRef = reportRef && /^QS-\d{8}-[A-Z0-9]{8}$/.test(reportRef) ? reportRef : undefined;
      const signature = JSON.stringify(request);
      if (!this.requestId || this.previousRequest !== signature) {
        this.requestId = crypto.randomUUID();
        this.previousRequest = signature;
      }
      request.id = this.requestId;
      const { submitRequest } = await import("../../lib/requestSubmission");
      const result = await submitRequest(request);
      track(type === "renovation" ? "renovation_request_saved" : type === "woningscan" ? "woningscan_request_saved" : "contact_request_saved", { page_type: type });
      form.reset();
      if (type === "woningscan") this.updateScanSelection();
      if (status) {
        status.textContent = result.ownerStatus === "failed"
          ? "Uw aanvraag is veilig opgeslagen. De e-mailmelding aan DIMAC kon nog niet worden verstuurd."
          : "Uw aanvraag is geregistreerd. Een bevestigingsmail is aangevraagd; controleer ook uw spammap.";
        status.className = "form-status form-status--success";
      }
    } catch (error) {
      if (status) {
        status.textContent = error instanceof Error ? error.message : `Uw aanvraag kon niet worden bevestigd. Probeer later opnieuw of mail ${COMPANY.email}.`;
        status.className = "form-status form-status--error";
      }
    } finally {
      if (submit) {
        if (type === "woningscan") this.updateScanSelection();
        else {
          submit.disabled = false;
          submit.textContent = type === "contact" ? "Bericht verzenden →" : "Aanvraag verzenden →";
        }
      }
    }
  }

  render() {
    const type = this.getAttribute("type") ?? "contact";
    const renovation = type === "renovation";
    const scan = type === "woningscan";
    const title = renovation ? "Bespreek uw renovatieplannen" : scan ? "Vraag uw Woningscan ter plaatse aan." : "Stuur ons een bericht";
    return html`
      
      <section class=${type === "contact" ? "section request-section request-section--contact" : "section request-section"}>
        <div class="container request-grid">
          <div><span class="eyebrow">${renovation ? "Projectintake" : scan ? "Aanvraag" : "Algemene vraag"}</span><h2>${title}</h2>
            ${renovation ? html`<p>Vertel ons kort over uw woning en plannen. Hoe concreter, hoe beter we kunnen inschatten hoe we u kunnen helpen. Geen enkel veld bindt u ergens aan.</p>` : scan ? html`<p>Een aanvraag is nog geen bevestigde afspraak of betaling. Na ontvangst stemmen we met u het bezoek af. Betalen gebeurt niet online.</p>` : html`<a class="text-link request-email" href="mailto:${COMPANY.email}" @click=${() => track("email_click", { page_type: "contact" })}><svg class="request-email__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"></rect><path d="m3 7 9 6 9-6"></path></svg>${COMPANY.email}</a>`}
            ${scan ? html`<div class="scan-selection">
              <p class="scan-selection__heading">Uw keuze</p>
              <div class="scan-selection__packages" role="radiogroup" aria-label="Kies uw Woningscan">${PHYSICAL_PRODUCTS.map((product) => html`
                <label><input type="radio" name="packageId" form="request-form" value=${product.id} ?checked=${new URLSearchParams(location.search).get("pakket") === product.id} @change=${this.updateScanSelection} /><span>${product.name}</span></label>
              `)}</div>
              <label class="scan-selection__drone" hidden><input type="checkbox" name="drone" form="request-form" @change=${this.updateScanSelection} /><span>Drone-dakscreening</span><strong>+${formatEuro(DRONE_OPTION.price)}</strong></label>
              <p class="scan-total" data-scan-total aria-live="polite" hidden></p>
              <p class="scan-selection__empty">Kies hierboven Woningscan of Woningscan Plus.</p>
            </div>` : ""}
            ${scan ? html`<figure class="request-scan-image"><img src="/assets/inspecteur-inkomhal.webp" alt="Inspecteur met tablet tijdens een Woningscan in een moderne inkomhal" loading="lazy" /><figcaption>Duidelijkheid in uw project, meerwaarde garanderen in uw toekomst.</figcaption></figure>` : ""}
          </div>
          <form id="request-form" class="form-grid" @submit=${(event: SubmitEvent) => this.submit(event)} @input=${this.startForm}>
            ${scan ? html`
              <label class="field"><span>Naam *</span><input name="name" autocomplete="name" maxlength="200" pattern=".*\\S.*" title="Vul uw naam in." required /></label>
              <label class="field"><span>E-mailadres *</span><input type="email" name="email" autocomplete="email" maxlength="255" pattern="[^@\\s]+@[^@\\s]+\\.[^@\\s]+" title="Vul een geldig e-mailadres in." required /></label>
              <label class="field"><span>Telefoon</span><input type="tel" name="phone" autocomplete="tel" maxlength="200" /></label>
              <label class="field"><span>Gewenste periode</span><select name="timing"><option value="">Kies een optie</option>${["Zo snel mogelijk", "Binnen 2 weken", "Binnen de maand", "Nog niet bepaald"].map((value) => html`<option>${value}</option>`)}</select></label>
              <label class="field field--wide"><span>Adres of gemeente van de woning *</span><input name="address" maxlength="200" pattern=".*\\S.*" title="Vul een adres of gemeente in." required /></label>
            ` : html`
              ${renovation ? html`
                <label class="field"><span>Type renovatie *</span><select name="renovationType" required><option value="">Kies een optie</option>${["Volledige renovatie van een woning", "Grondige renovatie na aankoop", "Transformatie of herindeling", "Andere"].map((value) => html`<option>${value}</option>`)}</select></label>
                <label class="field"><span>Locatie *</span><input name="location" maxlength="200" pattern=".*\\S.*" title="Vul een locatie in." required /></label>
                <label class="field"><span>Indicatief budget</span><select name="budget"><option value="">Nog niet bepaald</option>${["Minder dan €50.000", "€50.000 – €100.000", "€100.000 – €150.000", "€150.000 – €250.000", "Meer dan €250.000"].map((value) => html`<option>${value}</option>`)}</select></label>
                <label class="field"><span>Gewenste startperiode</span><select name="start"><option value="">Nog niet bepaald</option>${["Binnen 3 maanden", "3 tot 6 maanden", "6 tot 12 maanden", "Later dan 12 maanden"].map((value) => html`<option>${value}</option>`)}</select></label>
                <label class="field"><span>Algemene projectomvang</span><select name="scope"><option value="">Kies een optie</option>${["Volledige woning", "Meerdere ruimtes en technieken", "Schil en technieken", "Nog te bepalen"].map((value) => html`<option>${value}</option>`)}</select></label>
                <label class="field"><span>Gewenste aanpak</span><select name="approach"><option value="">Kies een optie</option>${["Volledige uitvoering en coördinatie door Dimac", "Samen bekijken wat het best past", "Ik heb al een architect"].map((value) => html`<option>${value}</option>`)}</select></label>
              ` : html`<label class="field field--wide"><span>Onderwerp</span><select name="subject"><option value="">Maak een keuze</option>${["Woningscan", "Totaalrenovatie", "Vastgoedprojecten", "Andere vraag"].map((value) => html`<option>${value}</option>`)}</select></label>`}
              <label class="field"><span>Naam *</span><input name="name" autocomplete="name" maxlength="200" pattern=".*\\S.*" title="Vul uw naam in." required /></label>
              <label class="field"><span>E-mail *</span><input type="email" name="email" autocomplete="email" maxlength="255" pattern="[^@\\s]+@[^@\\s]+\\.[^@\\s]+" title="Vul een geldig e-mailadres in." required /></label>
              <label class="field field--wide"><span>Telefoon</span><input type="tel" name="phone" autocomplete="tel" maxlength="200" /></label>
            `}
            <label class="field field--wide"><span>${type === "contact" ? "Bericht *" : "Toelichting"}${scan ? html`<small class="field-hint">Bijvoorbeeld: type woning, bouwjaar, uw plannen.</small>` : ""}</span><textarea name="message" rows=${scan ? 4 : 5} maxlength="4000" ?required=${type === "contact"}></textarea></label>
            ${scan ? html`<label class="field field--wide" data-other-documents hidden><span>Andere documenten<small class="field-hint">Optioneel. Welke andere documenten hebt u, bijvoorbeeld plannen, attesten of verslagen? U hoeft niets op te laden.</small></span><textarea name="otherDocuments" rows="3" maxlength=${OTHER_DOCUMENTS_LIMIT}></textarea></label>` : ""}
            <label class="sr-only">Website<input name="website" tabindex="-1" autocomplete="off" /></label>
            <p class="privacy-note field--wide">Uw gegevens worden gebruikt om uw aanvraag te beantwoorden. Lees ons <a href="/privacy">privacybeleid</a>.</p>
            ${scan ? html`<p class="privacy-note field--wide">Dit is een vrijblijvende aanvraag, geen definitieve overeenkomst of betalingsverplichting. Lees de <a href="/algemene-voorwaarden">algemene voorwaarden</a> en de informatie over het <a href="/algemene-voorwaarden#herroepingsrecht">herroepingsrecht</a>. DIMAC bevestigt de opdracht afzonderlijk.</p>` : ""}
            <div class="field--wide"><button class="button" type="submit">${type === "contact" ? "Bericht verzenden" : "Aanvraag verzenden"} <span>→</span></button><p class="form-status" data-status role="status" aria-live="polite"></p></div>
          </form>
        </div>
      </section>
    `;
  }
}

