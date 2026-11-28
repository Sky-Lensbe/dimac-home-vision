import { DRONE_OPTION, PHYSICAL_PRODUCTS, VAT_LABEL, formatEuro } from "../data/woningscan";
import { COMPANY } from "../lib/site";
import { track } from "../lib/analytics";
import { DimacElement, PublicElement, RequestFormElement, button, defineElement, html } from "./shared";

class DimacHeader extends DimacElement {
  open = false;

  connectedCallback() {
    super.connectedCallback();
    this.addConnectionEffect(() => {
      const onNavigation = () => {
        this.open = false;
        this.requestRender();
      };
      const onClick = (event: Event) => {
        if (event.composedPath().some((node) => node instanceof HTMLAnchorElement)) onNavigation();
      };
      window.addEventListener("popstate", onNavigation);
      this.addEventListener("click", onClick);
      return () => {
        window.removeEventListener("popstate", onNavigation);
        this.removeEventListener("click", onClick);
      };
    });
  }

  toggleMenu = () => {
    this.open = !this.open;
    this.requestRender();
  };

  render() {
    const nav = [
      ["/", "Home"], ["/projecten", "Onze projecten"], ["/totaalrenovaties", "Totaalrenovaties"],
      ["/woningscan", "Woningscan"], ["/over", "Over Dimac"], ["/contact", "Contact"],
    ];
    return html`
      
      <header class="site-header">
        <div class="site-wide site-header__inner">
          <a class="brand" href="/" aria-label="Dimac — home"><img src="/assets/dimac-logo.svg" width="88" height="60" alt="" /></a>
          <nav class="desktop-nav" aria-label="Hoofdnavigatie">${nav.map(([href, label]) => html`<a href=${href} class=${href === "/" ? location.pathname === "/" ? "is-active" : "" : location.pathname === href || location.pathname.startsWith(`${href}/`) ? "is-active" : ""}>${label}</a>`)}</nav>
          <a class="header-cta" href="/woningscan#pakketten" @click=${() => track("navigation_cta_click", { page_type: "navigatie", cta_label: "Vraag een Woningscan aan" })}>Vraag een Woningscan aan</a>
          <button class="menu-toggle" @click=${this.toggleMenu} aria-label=${this.open ? "Menu sluiten" : "Menu openen"} aria-expanded=${String(this.open)} aria-controls="mobile-menu">${this.open ? "×" : "☰"}</button>
        </div>
        ${this.open ? html`<nav id="mobile-menu" class="mobile-nav site-wide" aria-label="Mobiele navigatie">${nav.map(([href, label]) => html`<a href=${href}>${label}</a>`)}<a class="header-cta" href="/woningscan#pakketten" @click=${() => track("navigation_cta_click", { page_type: "navigatie", cta_label: "Vraag een Woningscan aan" })}>Vraag een Woningscan aan</a></nav>` : ""}
      </header>
    `;
  }
}

class DimacFooter extends DimacElement {
  render() {
    return html`
      
      <footer class="site-footer">
        <div class="site-wide">
          <span class="footer-rule" aria-hidden="true"></span>
          <div class="footer-grid">
            <div class="footer-brand"><a class="brand" href="/" aria-label="Dimac — home"><img src="/assets/dimac-logo.svg" width="88" height="60" alt="" /></a><p>Vastgoed ontwikkelen. Expertise delen. Waarde creëren.</p><a class="footer-cta" href="/woningscan#pakketten">Vraag een Woningscan aan</a></div>
            <div><h2>Navigatie</h2><a href="/">Home</a><a href="/projecten">Onze projecten</a><a href="/totaalrenovaties">Totaalrenovaties</a><a href="/woningscan">Woningscan</a><a href="/over">Over Dimac</a><a href="/contact">Contact</a></div>
            <div><h2>Contact</h2><a href="mailto:${COMPANY.email}">${COMPANY.email}</a><p>Regio ${COMPANY.region}</p><a href=${COMPANY.phoneHref}>${COMPANY.phone}</a></div>
          </div>
          <div class="footer-bottom"><span>© ${new Date().getFullYear()} Dimac. Alle rechten voorbehouden.</span><nav aria-label="Juridische informatie"><a href="/algemene-voorwaarden">Algemene voorwaarden</a><a href="/privacy">Privacyverklaring</a><a href="/cookies">Cookiebeleid</a><a href="/wettelijke-vermeldingen">Wettelijke vermeldingen</a></nav></div>
        </div>
      </footer>
    `;
  }
}

class DimacCta extends PublicElement {
  render() {
    return html`
      
      <section class="closing-cta"><div class="container">
        <span class="eyebrow">DIMAC</span><h2>${this.getAttribute("title") ?? ""}</h2>
        <p>${this.getAttribute("description") ?? ""}</p>
        ${button(this.getAttribute("href") ?? "/contact", this.getAttribute("label") ?? "Neem contact op")}
      </div></section>
    `;
  }
}

class DimacRequestForm extends RequestFormElement {
  requestId = "";
  previousRequest = "";
  startedAt = Date.now();

  async submit(event: SubmitEvent) {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const type = this.getAttribute("type") ?? "contact";
    const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]');
    const status = form.querySelector<HTMLElement>("[data-status]");
    const values = Object.fromEntries(new FormData(form).entries());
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
        type,
        startedAt: this.startedAt,
        website: String(values.website ?? ""),
        drone: form.querySelector<HTMLInputElement>('[name="drone"]')?.checked ?? false,
        packageId: form.querySelector<HTMLSelectElement>('[name="packageId"]')?.value || undefined,
      };
      const params = new URLSearchParams(window.location.search);
      const situation = params.get("situatie");
      const reportRef = params.get("rapport");
      request.situation = situation === "kopen" || situation === "renoveren" ? situation : undefined;
      request.reportRef = reportRef && /^QS-\d{8}-[A-Z0-9]{8}$/.test(reportRef) ? reportRef : undefined;
      const signature = JSON.stringify(request);
      if (!this.requestId || this.previousRequest !== signature) {
        this.requestId = crypto.randomUUID();
        this.previousRequest = signature;
      }
      request.id = this.requestId;
      const { submitRequest } = await import("../lib/requestSubmission");
      const result = await submitRequest(request);
      track(type === "renovation" ? "renovation_request_saved" : type === "woningscan" ? "woningscan_request_saved" : "contact_request_saved", { page_type: type });
      form.reset();
      if (status) {
        status.textContent = result.ownerStatus === "failed"
          ? "Uw aanvraag is veilig opgeslagen. De e-mailmelding aan DIMAC kon nog niet worden verstuurd."
          : "Uw aanvraag is geregistreerd. Een bevestigingsmail is aangevraagd; controleer ook uw spammap.";
        status.className = "form-status form-status--success";
      }
    } catch (error) {
      if (status) {
        status.textContent = error instanceof Error ? error.message : "Uw aanvraag kon niet worden bevestigd. Probeer later opnieuw of mail info@dimac.be.";
        status.className = "form-status form-status--error";
      }
    } finally {
      if (submit) {
        submit.disabled = false;
        submit.textContent = type === "contact" ? "Bericht verzenden →" : "Aanvraag verzenden →";
      }
    }
  }

  render() {
    const type = this.getAttribute("type") ?? "contact";
    const renovation = type === "renovation";
    const scan = type === "woningscan";
    const title = renovation ? "Bespreek uw renovatieplannen" : scan ? "Vraag uw Woningscan ter plaatse aan." : "Stuur ons een bericht";
    return html`
      
      <section class="section request-section">
        <div class="container request-grid">
          <div><span class="eyebrow">${renovation ? "Projectintake" : scan ? "Aanvraag" : "Algemene vraag"}</span><h2>${title}</h2>
            ${renovation ? html`<p>Vertel ons kort over uw woning en plannen. Hoe concreter, hoe beter we kunnen inschatten hoe we u kunnen helpen. Geen enkel veld bindt u ergens aan.</p>` : scan ? html`<p>Een aanvraag is nog geen bevestigde afspraak of betaling. Na ontvangst stemmen we met u het bezoek af. Betalen gebeurt niet online.</p>` : html`<a class="text-link request-email" href="mailto:${COMPANY.email}" @click=${() => track("email_click", { page_type: "contact" })}>${COMPANY.email}</a>`}
          </div>
          <form class="form-grid" @submit=${this.submit}>
            ${scan ? html`
              <label class="field field--wide"><span>Gekozen Woningscan</span><select name="packageId" required>${PHYSICAL_PRODUCTS.map((product) => html`<option value=${product.id} ?selected=${new URLSearchParams(window.location.search).get("pakket") === product.id}>${product.name} — ${formatEuro(product.price)} ${VAT_LABEL}</option>`)}</select></label>
              <label class="drone-option field--wide"><input type="checkbox" name="drone" /><span>Optioneel bij een inspectie ter plaatse: drone-dakscreening <strong>+${formatEuro(DRONE_OPTION.price)} ${VAT_LABEL}</strong><small>${DRONE_OPTION.text} ${DRONE_OPTION.condition}</small></span></label>
              <label class="field"><span>Naam *</span><input name="name" autocomplete="name" required /></label>
              <label class="field"><span>E-mailadres *</span><input type="email" name="email" autocomplete="email" required /></label>
              <label class="field"><span>Telefoon</span><input type="tel" name="phone" autocomplete="tel" /></label>
              <label class="field"><span>Gewenste periode</span><select name="timing"><option value="">Kies een optie</option>${["Zo snel mogelijk", "Binnen 2 weken", "Binnen de maand", "Nog niet bepaald"].map((value) => html`<option>${value}</option>`)}</select></label>
              <label class="field field--wide"><span>Adres of gemeente van de woning *</span><input name="address" required /></label>
            ` : html`
              ${renovation ? html`
                <label class="field"><span>Type renovatie *</span><select name="renovationType" required><option value="">Kies een optie</option>${["Volledige renovatie van een woning", "Grondige renovatie na aankoop", "Transformatie of herindeling", "Andere"].map((value) => html`<option>${value}</option>`)}</select></label>
                <label class="field"><span>Locatie *</span><input name="location" required /></label>
                <label class="field"><span>Indicatief budget</span><select name="budget"><option value="">Nog niet bepaald</option>${["Minder dan €50.000", "€50.000 – €100.000", "€100.000 – €150.000", "€150.000 – €250.000", "Meer dan €250.000"].map((value) => html`<option>${value}</option>`)}</select></label>
                <label class="field"><span>Gewenste startperiode</span><select name="start"><option value="">Nog niet bepaald</option>${["Binnen 3 maanden", "3 tot 6 maanden", "6 tot 12 maanden", "Later dan 12 maanden"].map((value) => html`<option>${value}</option>`)}</select></label>
                <label class="field"><span>Algemene projectomvang</span><select name="scope"><option value="">Kies een optie</option>${["Volledige woning", "Meerdere ruimtes en technieken", "Schil en technieken", "Nog te bepalen"].map((value) => html`<option>${value}</option>`)}</select></label>
                <label class="field"><span>Gewenste aanpak</span><select name="approach"><option value="">Kies een optie</option>${["Volledige uitvoering en coördinatie door Dimac", "Samen bekijken wat het best past", "Ik heb al een architect"].map((value) => html`<option>${value}</option>`)}</select></label>
              ` : html`<label class="field field--wide"><span>Onderwerp</span><select name="subject"><option value="">Kies een optie</option>${["Woningscan", "Totaalrenovatie", "Vastgoedprojecten", "Andere vraag"].map((value) => html`<option>${value}</option>`)}</select></label>`}
              <label class="field"><span>Naam *</span><input name="name" autocomplete="name" required /></label>
              <label class="field"><span>E-mailadres *</span><input type="email" name="email" autocomplete="email" required /></label>
              <label class="field field--wide"><span>Telefoon</span><input type="tel" name="phone" autocomplete="tel" /></label>
            `}
            <label class="field field--wide"><span>${type === "contact" ? "Bericht *" : "Toelichting"}</span><textarea name="message" rows="4" ?required=${type === "contact"}></textarea></label>
            <label class="sr-only">Website<input name="website" tabindex="-1" autocomplete="off" /></label>
            <p class="privacy-note field--wide">Uw gegevens worden gebruikt om uw aanvraag te beantwoorden. Lees ons <a href="/privacy">privacybeleid</a>.</p>
            <div class="field--wide"><button class="button" type="submit">${type === "contact" ? "Bericht verzenden" : "Aanvraag verzenden"} <span>→</span></button><p class="form-status" data-status role="status" aria-live="polite"></p></div>
          </form>
        </div>
      </section>
    `;
  }
}


defineElement("dimac-header", DimacHeader);
defineElement("dimac-footer", DimacFooter);
defineElement("dimac-cta", DimacCta);
defineElement("dm-request-form", DimacRequestForm);
