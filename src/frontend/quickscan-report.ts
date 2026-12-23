import { reportLogo } from "./brand";
import { CATEGORIES, type QuickscanReport } from "../lib/quickscan";
import { formatEuro, VAT_LABEL } from "../data/woningscan";
import { withReportRef, type IconId, type QuickscanReport23, type ReportV232, type ReportV233, type ReportV234 } from "../lib/quickscanReport";
import { ICONS, ILLUSTRATIONS, svgPath, type Shape } from "../lib/reportArt";
import { presentReport234, premiumLink234, recommendationScope234, REPORT_INFORMATION_TITLE } from "../../supabase/functions/_shared/quickscan/presentation234";
import { track } from "../lib/analytics";
import { button, html, svg } from "./shared";
import "./elements/report-diagram";
import { isAcute236, presentReport236 } from "../../supabase/functions/_shared/quickscan/presentation236";
import { isAcute235, presentReport235 } from "../../supabase/functions/_shared/quickscan/presentation235";
import { ACUTE_NEXT_STEP_235, type SafetyInstruction } from "../../supabase/functions/_shared/quickscan/safety235";
import { reportView237 } from "./quickscan-report237";
import { reportView239 } from "./quickscan-report239";
import { reportView240 } from "./quickscan-report240";
import { reportView241 } from "./quickscan-report241";
import { reportView238 } from "./quickscan-report238";

function art(shapes: Shape[], viewBox: string, className: string) {
  return html`<svg viewBox=${viewBox} class=${className} fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes.map((shape) => shape.k === "c"
    ? svg`<circle cx=${shape.x} cy=${shape.y} r=${shape.r} stroke-width=${shape.w ?? 1.4} stroke-dasharray=${shape.dash ? "2 2" : ""} class=${shape.accent ? "report-art-accent" : ""} fill=${shape.fill ? "currentColor" : "none"}></circle>`
    : svg`<path d=${svgPath(shape)} stroke-width=${shape.w ?? 1.4} stroke-dasharray=${shape.dash ? "2 2" : ""} class=${shape.accent ? "report-art-accent" : ""} fill=${shape.fill ? "currentColor" : "none"}></path>`)}</svg>`;
}

function icon(id: IconId) {
  return art(ICONS[id], "0 0 24 24", "report-icon");
}

function connectionDiagram(nodes: { icon: IconId; label: string; caption: string }[]) {
  return html`<dimac-report-diagram class="report-diagram report-diagram--${nodes.length}">
    <svg aria-hidden="true">${nodes.slice(1).map(() => svg`<line stroke="currentColor" stroke-width="1.25" stroke-dasharray="4 4"></line>`)}</svg>
    ${nodes.map((node) => html`<div class="report-diagram__node"><span>${icon(node.icon)}</span><strong>${node.label}</strong><small>${node.caption}</small></div>`)}
  </dimac-report-diagram>`;
}

function barometer(report: QuickscanReport, showNote = true) {
  return html`<div class="report-barometer" role="img" aria-label=${`Renovatiebarometer: ${report.category.label}`}>
    <div class="report-barometer__scale">${CATEGORIES.map((category, i) => html`<div class=${report.level === i ? "is-current" : ""}><span></span><small>${category.label}</small></div>`)}</div>
    <h3>${report.category.label}</h3><p>${report.category.text}</p>
    ${showNote ? html`<p class="report-small">De barometer geeft de signalen weer die u zelf opgeeft, niet een bewezen renovatienoodzaak.</p>` : ""}
  </div>`;
}

/** 2.3.5: officiële stap-voor-stapinstructies voor acute meldingen; andere SAFE-ID's tonen hun opgeslagen tekst. */
function safety235(report: QuickscanReport, instructions: SafetyInstruction[], version236 = false) {
  const byId = new Map(instructions.map((i) => [i.id, i]));
  return html`<div class="report-safety report-safety--acute" role="alert"><p class="eyebrow">Veiligheid eerst</p>${report.safety.map((item) => {
    const i = byId.get(item.id as SafetyInstruction["id"]);
    return i ? html`<article><strong>${i.title}${version236 && item.collective ? " — gemeenschappelijke delen" : ""}</strong><p>${i.intro}</p><ul>${i.steps.map((step) => html`<li><strong>${step.label}:</strong> ${step.text}</li>`)}</ul></article>` : html`<article><strong>${item.title}</strong><p>${item.text}</p></article>`;
  })}</div>`;
}

function safety(report: QuickscanReport) {
  return report.safety.length ? html`<div class="report-safety" role="alert"><p class="eyebrow">Veiligheid eerst</p>${report.safety.map((item) => html`<article><strong>${item.title}</strong><p>${item.text}</p></article>`)}</div>` : "";
}

function page(number: number, reportNumber: string, content: unknown) {
  return html`<section class="report-page">
    <header>${reportLogo()}<span>Woningscan / Quickscan</span><span>0${number} / 03</span></header>
    <div class="report-page__content">${content}</div>
    <footer><span>Bouwkundige expertise voor een zekere woning</span><span>${reportNumber}</span></footer>
  </section>`;
}

function modernReport(snapshot: QuickscanReport23, reportNumber: string) {
  const v236 = snapshot.reportVersion === "qs-report-2.3.6";
  const v235 = snapshot.reportVersion === "qs-report-2.3.5";
  const report = v236 ? presentReport236(snapshot) : v235 ? presentReport235(snapshot) : presentReport234(snapshot);
  const modern = v236 || v235 || report.reportVersion === "qs-report-2.3.4";
  const acute = isAcute235(report) || isAcute236(report);
  const v = report.v23;
  const x = (report as { v232?: ReportV232 }).v232;
  const x3 = (report as { v233?: ReportV233 }).v233;
  const x4 = (report as { v234?: ReportV234 }).v234;
  const actions = x?.actions.technical ?? v.actions;
  const documents = x3?.documents ?? x?.documents ?? v.documents;
  const rec = v.recommendation;
  const payload = { item_id: rec.productId ?? "none", reason_code: rec.reasonCode };
  const cta = rec.ctaPath ? withReportRef(rec.ctaPath, reportNumber) : null;
  return html`<div class=${modern ? "report-modern" : ""}>
    ${acute && report.v235 ? safety235(snapshot, report.v235.instructions, v236) : safety(report)}
    ${page(1, reportNumber, html`
      <div class="report-cover"><div><p class="eyebrow">Persoonlijk woningrapport</p><h2>Uw woning<br />in beeld.</h2>
        ${v.facts.length ? html`<p>${v.facts.map((fact) => fact.value).join(" · ")}</p>` : ""}
        <p>Een heldere eerste analyse van uw ${report.apartment ? "appartement" : "woning"}, op basis van uw eigen antwoorden in de DIMAC Quickscan.</p></div>
        ${modern ? html`<figure class="report-art"><img src="/assets/dimac-gebouw.png" alt="DIMAC architectuurtekening van een gebouw" /><img src="/assets/dimac-woning.png" alt="DIMAC architectuurtekening van een woning" /></figure>` : html`<figure class="report-illustration">${art(ILLUSTRATIONS[v.illustration], "0 0 220 150", "report-illustration__svg")}<figcaption>Illustratie, geen weergave van uw woning</figcaption></figure>`}
      </div>
      ${modern ? html`<p class="report-motto">Vastgoed ontwikkelen. Expertise delen. <span>Waarde creëren.</span></p>` : ""}
      <div class="report-box report-box--warm report-meter"><p class="eyebrow">Uw renovatiebarometer</p>${barometer(report, !modern)}</div>
      ${v.highlights.length ? modern ? html`<div class="report-highlights-heading"><h3>Dit verdient uw aandacht</h3><span>Op basis van uw antwoorden</span></div><ol class="report-highlights">${v.highlights.map((item, index) => html`<li class=${item.safety ? "report-highlight--safety" : ""}><div class="report-highlight-title">${icon(item.icon)}<div><span>${String(index + 1).padStart(2, "0")}</span><strong>${item.title}</strong></div></div><p>${item.short}</p><i aria-hidden="true"></i></li>`)}</ol>` : html`<h3>Dit verdient uw aandacht</h3><ol class="report-highlights">${v.highlights.map((item, index) => html`<li class=${item.safety ? "report-highlight--safety" : ""}>${icon(item.icon)}<span>${String(index + 1).padStart(2, "0")}</span><strong>${item.title}</strong><p>${item.short}</p></li>`)}</ol>` : ""}
      <div class="report-conclusion"><p class="eyebrow">Eerste conclusie</p><p>${x3?.conclusion ?? v.conclusion}</p></div>
    `)}
    ${page(2, reportNumber, html`
      ${modern ? html`<div class="report-section-heading"><div><p class="eyebrow">Analyse per bouwdeel</p><h2>De resultaten in detail.</h2></div><p>Per bouwdeel ziet u de gemelde signalen, ontbrekende informatie en aandachtspunten.</p></div>` : html`<p class="eyebrow">Analyse per bouwdeel</p><h2>De resultaten in detail.</h2><p>Op basis van uw antwoorden geven we per thema een eerste inschatting. Dit is een indicatie en geen technische diagnose. Een lage score bewijst niet dat een onderdeel in orde is.</p>`}
      <ul class="report-items report-domains">${v.domains.map((domain) => html`<li>${icon(domain.icon)}<div class="report-item-content"><strong>${domain.title}</strong><p>${domain.analysis}</p>${domain.missing ? html`<p class="report-small">${domain.missing}</p>` : ""}${domain.scopeNote ? html`<p class="report-small">${domain.scopeNote}</p>` : ""}</div><span class="report-status report-status--${domain.status}">${domain.statusLabel}</span></li>`)}</ul>
      ${v.connections.length ? html`<div class="report-box report-box--warm report-connections"><p class="eyebrow">Wat vertellen uw antwoorden samen?</p><h3>Verbanden die het verschil maken.</h3>${v.connections.map((connection) => html`<article class="report-connection"><strong>${connection.title}</strong>${connectionDiagram(connection.nodes)}<div><p>${connection.text}</p>${!modern ? html`<p class="report-small">Een mogelijk verband, geen bewezen oorzaak.</p>` : ""}</div></article>`)}</div>` : ""}
      ${v236 && report.v236?.safetyTransition ? html`<p class="report-danger">${report.v236.safetyTransition}</p>` : ""}
      ${x && modern ? html`<div class="report-box report-energy"><p class="eyebrow">Energie en mogelijke verplichtingen</p><h3>${x.energy.title}</h3><p>${x.energy.text}</p>${x.energy.points.length ? html`<ul>${x.energy.points.map((item) => html`<li>${item}</li>`)}</ul>` : ""}
        ${x.legal.length ? html`<div class="report-legal">${x.legal.map((legal) => html`<article class="report-legal-item"><strong>${legal.title}</strong><p>${legal.text}</p><ul>${legal.verify.map((item) => html`<li>${item}</li>`)}</ul><p class="report-small">Bron: ${legal.sources.map((source) => html`<a href=${source.url} target="_blank" rel="noopener noreferrer">${source.label}</a> `)}</p></article>`)}
        <p class="report-small">Informatieve context, geen individueel juridisch advies. Gecontroleerd op ${new Date(x.legalVerifiedAt).toLocaleDateString("nl-BE")}.</p></div>` : ""}
      </div>` : x ? html`<div class="report-box"><p class="eyebrow">Energie en mogelijke verplichtingen</p><h3>${x.energy.title}</h3><p>${x.energy.text}</p><ul>${x.energy.points.map((item) => html`<li>${item}</li>`)}</ul>
        ${x.legal.map((legal) => html`<article class="report-conclusion"><strong>${legal.title}</strong><p>${legal.text}</p><ul>${legal.verify.map((item) => html`<li>${item}</li>`)}</ul><p class="report-small">Bron: ${legal.sources.map((source) => html`<a href=${source.url} target="_blank" rel="noopener noreferrer">${source.label}</a> `)}</p></article>`)}
        ${x.legal.length ? html`<p class="report-small">Informatieve context, geen individueel juridisch advies. Gecontroleerd op ${new Date(x.legalVerifiedAt).toLocaleDateString("nl-BE")}.</p>` : ""}
      </div>` : ""}
      ${x4 ? html`<div class="report-box report-premiums"><p class="eyebrow">Premies en financiering</p><h3>${x4.premiums.title}</h3><p>${x4.premiums.intro}</p>
        ${x4.premiums.relevant.length ? html`<p>${v236 ? report.v236?.premiumRelevanceLabel : "Op basis van uw antwoorden kunnen onder meer deze werken in aanmerking komen"}: ${x4.premiums.relevant.join(", ")}.</p>` : ""}
        <p>${x4.premiums.note}</p><ul>${x4.premiums.sources.map((source) => { const link = premiumLink234(source); return html`<li><a href=${link.url} target="_blank" rel="noopener noreferrer">${link.label}</a><p class="report-small">${link.caption}</p></li>`; })}</ul><p class="report-small">${x4.premiums.closing}</p>
      </div>` : ""}
      ${x3?.coverage || v.information?.topics.length || report.unknown.items.length || report.unknown.skipped?.length ? html`<h3>Wat weten we nog niet?</h3><p><strong>${x3?.coverage?.label ?? report.unknown.label}.</strong> ${v.information?.sentence ?? report.unknown.sentence}</p>${report.unknown.skipped?.length ? html`<p class="report-small">Overgeslagen: ${report.unknown.skipped.map((item) => item.label).join("; ")}.</p>` : ""}` : ""}
      ${report.notices?.map((notice) => html`<article class="report-notice"><strong>${notice.title}</strong><p>${notice.text}</p></article>`)}
      ${report.apartment ? html`<div class="report-box"><p class="eyebrow">Mede-eigendom</p><h3>Uw appartement en de VME</h3>
        ${v.coOwnership ? html`<div class="report-highlights">${v.coOwnership.cards.map((card) => html`<article>${icon(card.icon)}<strong>${card.title}</strong><p>${card.text}</p>${card.uncertain ? html`<small>Nog te verduidelijken</small>` : ""}</article>`)}</div>
          ${report.apartment.groups?.filter((group) => group.signals.length && group.title !== "Financiële onzekerheden").map((group) => html`<article><strong>${group.title}</strong><ul>${group.signals.map((item) => html`<li>${item}</li>`)}</ul></article>`)}
          <h3>${v236 ? report.v236?.questionsTitle : "Vragen voor de verkoper of syndicus"}</h3><ol>${v.coOwnership.questions.map((item) => html`<li>${item}</li>`)}</ol><h4>${v236 ? report.v236?.checklistTitle : "Aankoopchecklist"}</h4><ul>${v.coOwnership.checklist.map((item) => html`<li>${item}</li>`)}</ul><p class="report-small">Onbekende documenten zijn niet automatisch onbestaand. Gemeenschappelijke problemen tellen niet mee in de privatieve barometer; veiligheidsadvies blijft van toepassing.</p>`
          : html`${report.apartment.groups?.filter((group) => group.signals.length).map((group) => html`<article><strong>${group.title}</strong><ul>${group.signals.map((item) => html`<li>${item}</li>`)}</ul></article>`)}<ul>${report.apartment.syndic.map((item) => html`<li>${item}</li>`)}</ul><ul>${report.apartment.notes.map((item) => html`<li>${item}</li>`)}</ul>`}
      </div>` : ""}
    `)}
    ${page(3, reportNumber, html`
      ${modern ? html`<div class="report-section-heading"><div><p class="eyebrow">Praktisch advies</p><h2>${v.adviceTitle}</h2></div><p>Met deze acties verduidelijkt u de belangrijkste aandachtspunten en onzekerheden.</p></div>` : html`<p class="eyebrow">Praktisch advies</p><h2>${v.adviceTitle}</h2><p>Met deze acties verduidelijkt u de belangrijkste aandachtspunten en onzekerheden.</p>`}
      ${actions.length ? html`<ol class="report-items">${actions.map((action, index) => html`<li><span class="report-number">${String(index + 1).padStart(2, "0")}</span>${icon(action.icon)}<div class="report-item-content"><strong>${action.title}</strong><p>${action.text}</p>${action.next ? html`<p class="report-small">Volgende stap: ${action.next}</p>` : ""}</div></li>`)}</ol>` : html`<p>Op basis van uw antwoorden zijn er geen specifieke acties nodig.</p>`}
      ${x?.phases.length ? modern ? html`<div class="report-box report-phases"><p class="eyebrow">Voorlopig digitaal advies</p><h3>Uw voorlopig renovatietraject</h3><ol>${x.phases.map((phase) => html`<li><span>${phase.id}</span><div><strong>${phase.title}</strong><p class="report-small">${phase.why}</p><ul>${phase.items.map((item) => html`<li>${item}</li>`)}</ul>${phase.decide ? html`<p class="report-small">Beslissing hangt af van: ${phase.decide}</p>` : ""}</div></li>`)}</ol></div>` : html`<div class="report-box"><p class="eyebrow">Voorlopig digitaal advies</p><h3>Uw voorlopig renovatietraject</h3><ol>${x.phases.map((phase) => html`<li><strong>${phase.id} · ${phase.title}</strong><p class="report-small">${phase.why}</p><ul>${phase.items.map((item) => html`<li>${item}</li>`)}</ul>${phase.decide ? html`<p class="report-small">Beslissing hangt af van: ${phase.decide}</p>` : ""}</li>`)}</ol><p class="report-small">Dit traject is geen uitvoeringsbestek, technische keuring of kostenraming.</p></div>` : ""}
      ${x?.actions.documents.length ? html`<h3>Documenten en verplichtingen nagaan</h3><ul class="report-items report-document-actions">${x.actions.documents.map((item) => html`<li>${icon(item.icon)}<div class="report-item-content"><strong>${item.title}</strong><p>${item.text}</p></div></li>`)}</ul>` : ""}
      ${documents.length ? html`<div class="report-box report-box--warm"><p class="eyebrow">Handige documenten</p><h3>Documenten om op te vragen.</h3><ul class="report-documents">${documents.map((doc) => modern ? html`<li>${icon("doc")}<div><div class="report-document-heading"><span>${doc.label}</span><span class="report-document-status">${doc.statusLabel}</span>${"contentLabel" in doc && doc.contentLabel ? html`<span class="report-document-content">${doc.contentLabel}</span>` : ""}</div>${doc.note ? html`<p class="report-small">${doc.note}</p>` : ""}</div></li>` : html`<li>${icon("doc")}<div><strong>${doc.label}</strong> · ${doc.statusLabel}${"contentLabel" in doc && doc.contentLabel ? html` · ${doc.contentLabel}` : ""}${doc.note ? html`<p class="report-small">${doc.note}</p>` : ""}</div></li>`)}</ul><p class="report-small">Een onbekend document is niet automatisch afwezig.</p></div>` : ""}
      ${acute && report.v235 ? html`<div class="report-box report-recommendation report-recommendation--safety"><p class="eyebrow">Uw volgende stap</p><h3>${ACUTE_NEXT_STEP_235.title}</h3><h4 class="report-advice-label">Waarom dit advies?</h4><p>${ACUTE_NEXT_STEP_235.text}</p>${report.v235.sources.length ? html`<p class="report-small">Officiële bronnen: ${report.v235.sources.map((source) => html`<a href=${source.url} target="_blank" rel="noopener noreferrer">${source.label}</a> `)}</p>` : ""}</div>` : html`<div class="report-box report-recommendation"><p class="eyebrow">Uw aanbevolen volgende stap</p>
        ${rec.safetyFirst ? html`<p class="report-danger">Volg eerst het veiligheidsadvies bovenaan dit rapport. Een Woningscan vervangt geen onmiddellijke veiligheidsmaatregel.</p>` : ""}
        <h3>${rec.title}</h3><h4 class="report-advice-label">${v236 ? report.v236?.adviceLabel : "Waarom deze dienst?"}</h4><p>${rec.motivation}</p>${rec.gains || rec.benefits.length ? html`<h4 class="report-advice-label">Concrete meerwaarde</h4>` : ""}${rec.gains ? html`<p>${rec.gains}</p>` : ""}
        <ul class="report-benefits">${rec.benefits.map((benefit) => html`<li>${modern ? html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"></path></svg>` : ""}${benefit}</li>`)}</ul>
        ${rec.price !== null ? html`<p class="report-price">${formatEuro(rec.price)} <small>${VAT_LABEL}</small>${rec.availability === "coming_soon" ? html` <small>Binnenkort beschikbaar</small>` : ""}</p>` : ""}
        ${rec.drone ? html`<details @toggle=${(event: Event) => { if ((event.currentTarget as HTMLDetailsElement).open) track("quickscan_drone_info_view", payload); }}><summary>Optioneel: drone-dakscreening + ${formatEuro(rec.drone.price)} ${VAT_LABEL}</summary><p>${rec.drone.text}</p><p class="report-small">${rec.drone.condition} De optie staat standaard uit; u kiest ze zelf in het aanvraagformulier.</p></details>` : ""}
        <div class="button-row no-print">${cta ? html`<a class="button" href=${cta} @click=${() => track("quickscan_recommendation_cta_click", payload)}>${rec.ctaLabel}${modern ? html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14m-7-7 7 7-7 7"></path></svg>` : " →"}</a>` : rec.productId ? html`<button class="button" disabled>${rec.ctaLabel}</button>` : ""}<a class="button button--outline" href=${rec.infoPath} @click=${() => track("quickscan_recommendation_compare_click", payload)}>${rec.infoLabel}</a></div>
        ${rec.secondary ? html`<p>${rec.secondary.text} <a href=${withReportRef(rec.secondary.path, reportNumber)} @click=${() => track("quickscan_recommendation_secondary_click", { item_id: rec.secondary?.productId, reason_code: rec.reasonCode })}>${rec.secondary.name} (${formatEuro(rec.secondary.price)})</a></p>` : ""}
        ${rec.limitation || rec.price !== null ? html`<h4 class="report-advice-label">Afbakening</h4>` : ""}${rec.limitation ? html`<p class="report-small">${modern ? recommendationScope234(rec.limitation) : rec.limitation}</p>` : ""}${rec.price !== null ? html`<p class="report-small">${rec.priceNote}</p>` : ""}
      </div>`}
      <p class="eyebrow">${modern ? REPORT_INFORMATION_TITLE : "Grenzen van de Quickscan"}</p><p class="report-small">${report.limits}</p>
    `)}
  </div>`;
}

function legacyReport(report: QuickscanReport) {
  return html`${safety(report)}<div class="report-legacy">
    <section><p class="eyebrow">Hoofdstuk 1</p><h2>Uw woningprofiel</h2><dl>${report.profile.map((item) => html`<div><dt>${item.label}</dt><dd>${item.value}</dd></div>`)}</dl></section>
    <section><h2>Uw renovatiebarometer</h2>${barometer(report)}</section>
    <section><h2>Uw belangrijkste aandachtspunten</h2>${report.points.length ? html`<ol>${report.points.map((point) => html`<li><strong>${point.title}</strong><p>${point.text}</p><p class="report-small">Volgende stap: ${point.next}</p></li>`)}</ol>` : html`<p>Er zijn op basis van uw antwoorden geen uitgesproken aandachtspunten gemeld.</p>`}</section>
    ${report.energy?.length ? html`<section><h2>Energetische aandachtspunten</h2><ul>${report.energy.map((item) => html`<li>${item}</li>`)}</ul></section>` : ""}
    ${report.notices?.length ? html`<section><h2>Aandachtspunten zonder invloed op de barometer</h2>${report.notices.map((item) => html`<article><strong>${item.title}</strong><p>${item.text}</p></article>`)}</section>` : ""}
    <section><h2>Wat weten we nog niet?</h2><p><strong>${report.unknown.label}</strong></p><p>${report.unknown.text}</p><p>${report.unknown.sentence}</p>${report.unknown.skipped?.length ? html`<p>Overgeslagen vragen (ontbrekende informatie): ${report.unknown.skipped.map((item) => item.label).join("; ")}.</p>` : ""}</section>
    ${report.apartment ? html`<section><h2>${report.apartment.title}</h2>${report.apartment.groups ? report.apartment.groups.map((group) => html`<article><strong>${group.title}</strong><dl>${group.items.map((item) => html`<div><dt>${item.label}</dt><dd>${item.value}</dd></div>`)}</dl><ul>${group.signals.map((item) => html`<li>${item}</li>`)}</ul></article>`) : html`<dl>${report.apartment.items.map((item) => html`<div><dt>${item.label}</dt><dd>${item.value}</dd></div>`)}</dl><ul>${report.apartment.signals.map((item) => html`<li>${item}</li>`)}</ul>`}<ul>${report.apartment.syndic?.map((item) => html`<li>${item}</li>`)}</ul><ul>${report.apartment.notes.map((item) => html`<li>${item}</li>`)}</ul></section>` : ""}
    ${report.combinations.length ? html`<section><h2>Renovaties slim combineren</h2>${report.combinations.map((item) => html`<article><strong>${item.title}</strong><p>${item.text}</p></article>`)}</section>` : ""}
    <section><h2>Samenvatting</h2><p>${report.summary}</p></section>
    <section><h2>Een mogelijke volgende stap</h2><div class="report-box report-box--warm"><p class="eyebrow">Vrijblijvend advies</p><h3>${report.nextStep.title}</h3><p>${report.nextStep.text}</p>${report.droneText ? html`<p>${report.droneText}</p>` : ""}${button("/contact", "Neem vrijblijvend contact op")}</div></section>
    <section><h2>Grenzen van de Quickscan</h2><p>${report.limits}</p></section>
  </div>`;
}

export function reportView(report: QuickscanReport, reportNumber: string) {
  if (report.reportVersion === "qs-report-2.4.1") return reportView241(report, reportNumber);
  if (report.reportVersion === "qs-report-2.4.0") return reportView240(report, reportNumber);
  if (report.reportVersion === "qs-report-2.3.9") return reportView239(report, reportNumber);
  if (report.reportVersion === "qs-report-2.3.8") return reportView238(report, reportNumber);
  if (report.reportVersion === "qs-report-2.3.7") return reportView237(report, reportNumber);
  return "v23" in report && report.v23 ? modernReport(report as QuickscanReport23, reportNumber) : legacyReport(report);
}
