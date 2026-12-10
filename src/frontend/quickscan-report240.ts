/**
 * Online presentation of rapportversie 2.4.0: chapter structure 01–09 with separate building-part blocks.
 * Reads the stored snapshot only (v240 model); historical renderers stay untouched.
 */
import { reportLogo } from "./brand";
import { CATEGORIES, type QuickscanReport } from "../lib/quickscan";
import { formatEuro, VAT_LABEL } from "../data/woningscan";
import { withReportRef, type IconId, type QuickscanReport23, type ReportV232, type ReportV233, type ReportV234 } from "../lib/quickscanReport";
import { ICONS, svgPath, type Shape } from "../lib/reportArt";
import { premiumLink234, recommendationScope234 } from "../../supabase/functions/_shared/quickscan/presentation234";
import { presentReport238, paragraphs238 } from "../../supabase/functions/_shared/quickscan/presentation238";
import type { Content240 } from "../../supabase/functions/_shared/quickscan/content240";
import { PLAN_TITLES } from "../../supabase/functions/_shared/quickscan/knowledge/library240";
import { track } from "../lib/analytics";
import { html, svg } from "./shared";
import "./elements/report-diagram";

const prose = (text: string) => html`<div class="report-prose">${paragraphs238(text).map((p) => html`<p>${p}</p>`)}</div>`;
function art(shapes: Shape[], viewBox: string, className: string) {
  return html`<svg viewBox=${viewBox} class=${className} fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes.map((s) => s.k === "c"
    ? svg`<circle cx=${s.x} cy=${s.y} r=${s.r} stroke-width=${s.w ?? 1.4} stroke-dasharray=${s.dash ? "2 2" : ""} class=${s.accent ? "report-art-accent" : ""} fill=${s.fill ? "currentColor" : "none"}></circle>`
    : svg`<path d=${svgPath(s)} stroke-width=${s.w ?? 1.4} stroke-dasharray=${s.dash ? "2 2" : ""} class=${s.accent ? "report-art-accent" : ""} fill=${s.fill ? "currentColor" : "none"}></path>`)}</svg>`;
}
const icon = (id: IconId) => art(ICONS[id], "0 0 24 24", "report-icon");
const chapter = (n: number, title: string, intro?: string) => html`<div class="report-section-heading report-chapter"><div><p class="eyebrow">${String(n).padStart(2, "0")}</p><h2>${title}</h2></div>${intro ? html`<p>${intro}</p>` : ""}</div>`;
function diagram(nodes: { icon: IconId; label: string; caption: string }[]) {
  return html`<dimac-report-diagram class="report-diagram report-diagram--${nodes.length}"><svg aria-hidden="true">${nodes.slice(1).map(() => svg`<line stroke="currentColor" stroke-width="1.25" stroke-dasharray="4 4"></line>`)}</svg>
    ${nodes.map((n) => html`<div class="report-diagram__node"><span>${icon(n.icon)}</span><strong>${n.label}</strong><small>${n.caption}</small></div>`)}</dimac-report-diagram>`;
}

export function reportView240(snapshot: QuickscanReport, reportNumber: string) {
  const stored = snapshot as QuickscanReport23 & { v240?: Content240 };
  if (stored.v235?.acute.length) return html`<p role="alert">Dit rapport is niet beschikbaar wegens een acute veiligheidsblokkade.</p>`;
  const report = { ...presentReport238({ ...structuredClone(stored), reportVersion: "qs-report-2.3.8" }), v240: stored.v240 } as QuickscanReport23 & { v240: Content240 };
  const v = report.v23, x = (report as { v232?: ReportV232 }).v232, x3 = (report as { v233?: ReportV233 }).v233, x4 = (report as { v234?: ReportV234 }).v234;
  const c = report.v240, CH = c.chapters, rec = v.recommendation;
  const docs = x3?.documents ?? x?.documents ?? v.documents;
  const payload = { item_id: rec.productId ?? "none", reason_code: rec.reasonCode };
  const cta = rec.ctaPath ? withReportRef(rec.ctaPath, reportNumber) : null;
  let n = 0; const next = () => ++n;
  const planBlock = { priorities: c.plan.priorities.length ? html`<h3>${PLAN_TITLES.priorities}</h3><ol class="report-items">${c.plan.priorities.map((a, i) => html`<li><span class="report-number">${String(i + 1).padStart(2, "0")}</span>${icon(a.icon as IconId)}<div class="report-item-content"><strong>${a.title}</strong>${prose(a.text)}</div></li>`)}</ol>` : "",
    documents: c.plan.documents.length || docs.length ? html`<h3>${PLAN_TITLES.documents}</h3>${c.plan.documents.length ? html`<ul class="report-items report-document-actions">${c.plan.documents.map((d) => html`<li>${icon(d.icon as IconId)}<div class="report-item-content"><strong>${d.title}</strong><p>${d.text}</p></div></li>`)}</ul>` : ""}
      ${docs.length ? html`<ul class="report-documents">${docs.map((d) => html`<li>${icon("doc")}<div><div class="report-document-heading"><span>${d.label}</span><span class="report-document-status">${d.statusLabel}</span>${"contentLabel" in d && d.contentLabel ? html`<span class="report-document-content">${d.contentLabel}</span>` : ""}</div>${d.note ? html`<p class="report-small">${d.note}</p>` : ""}</div></li>`)}</ul>` : ""}` : "",
    future: c.plan.future.length ? html`<h3>${PLAN_TITLES.future}</h3><ol class="report-phases-240">${c.plan.future.map((ph) => html`<li><strong>${ph.title}</strong><p class="report-small">${ph.why}</p><ul>${ph.items.map((i) => html`<li>${i}</li>`)}</ul></li>`)}</ol>` : "" };
  return html`<div class="report-modern report-238 report-240">
    <section class="report-page"><header>${reportLogo()}<span>Woningscan / Quickscan</span><span>${reportNumber}</span></header><div class="report-page__content">
      ${chapter(next(), CH[0])}
      <div class="report-cover"><div>${v.facts.length ? html`<p>${v.facts.map((f) => f.value).join(" · ")}</p>` : ""}<p>Een heldere eerste analyse van uw ${report.apartment ? "appartement" : "woning"}, op basis van uw eigen antwoorden in de DIMAC Quickscan.</p></div>
        <figure class="report-art"><img src="/assets/dimac-gebouw.png" alt="DIMAC architectuurtekening van een gebouw" /><img src="/assets/dimac-woning.png" alt="DIMAC architectuurtekening van een woning" /></figure></div>
      <p class="report-motto">Vastgoed ontwikkelen. Expertise delen. <span>Waarde creëren.</span></p>
      ${chapter(next(), CH[1])}
      <div class="report-box report-box--warm report-meter"><div class="report-barometer" role="img" aria-label=${`Renovatiebarometer: ${report.category.label}`}><div class="report-barometer__scale">${CATEGORIES.map((cat, i) => html`<div class=${report.level === i ? "is-current" : ""}><span></span><small>${cat.label}</small></div>`)}</div><h3>${report.category.label}</h3><p>${report.category.text}</p></div></div>
      ${v.highlights.length ? html`<div class="report-highlights-heading"><h3>Dit verdient uw aandacht</h3><span>Op basis van uw antwoorden</span></div><ol class="report-highlights report-highlights--${v.highlights.length}">${v.highlights.map((h, i) => html`<li><div class="report-highlight-title">${icon(h.icon)}<div><span>${String(i + 1).padStart(2, "0")}</span><strong>${h.title}</strong></div></div><p>${h.short}</p><i aria-hidden="true"></i></li>`)}</ol>` : ""}
      <div class="report-conclusion"><p class="eyebrow">Eerste conclusie</p><p>${x3?.conclusion ?? v.conclusion}</p></div>

      ${chapter(next(), CH[2], "Per bouwdeel: wat uw antwoorden betekenen en wat u best verduidelijkt.")}
      <ul class="report-items report-domains report-parts">${c.parts.map((p) => html`<li data-part=${p.id}>${icon(p.icon as IconId)}<div class="report-item-content"><strong>${p.title}</strong>${prose(p.text)}${p.next ? html`<p class="report-small report-next"><strong>Volgende stap:</strong> ${p.next}</p>` : ""}</div>${p.statusLabel ? html`<span class="report-status report-status--${p.status}">${p.statusLabel}</span>` : ""}</li>`)}</ul>

      ${v.connections.length ? html`${chapter(next(), CH[3])}<div class="report-box report-box--warm report-connections">${v.connections.map((k) => html`<article class="report-connection"><strong>${k.title}</strong>${diagram(k.nodes)}<div>${prose(k.text)}</div></article>`)}</div>` : ""}

      ${x || x4 ? html`${chapter(next(), CH[4])}${x ? html`<div class="report-box report-energy"><h3>${x.energy.title}</h3><p>${x.energy.text}</p>${x.energy.points.length ? html`<ul>${x.energy.points.map((i) => html`<li>${i}</li>`)}</ul>` : ""}
        ${x.legal.length ? html`<div class="report-legal">${x.legal.map((l) => html`<article class="report-legal-item"><strong>${l.title}</strong><p>${l.text}</p><ul>${l.verify.map((i) => html`<li>${i}</li>`)}</ul><p class="report-small">Bron: ${l.sources.map((s) => html`<a href=${s.url} target="_blank" rel="noopener noreferrer">${s.label}</a> `)}</p></article>`)}<p class="report-small">Informatieve context, gecontroleerd op ${new Date(x.legalVerifiedAt).toLocaleDateString("nl-BE")}.</p></div>` : ""}</div>` : ""}
        ${x4 ? html`<div class="report-box report-premiums"><h3>${x4.premiums.title}</h3><p>${x4.premiums.intro}</p>${x4.premiums.relevant.length ? html`<p>${report.v236?.premiumRelevanceLabel}: ${x4.premiums.relevant.join(", ")}.</p>` : ""}<p>${x4.premiums.note}</p><ul>${x4.premiums.sources.map((s) => { const l = premiumLink234(s); return html`<li><a href=${l.url} target="_blank" rel="noopener noreferrer">${l.label}</a><p class="report-small">${l.caption}</p></li>`; })}</ul><p class="report-small">${x4.premiums.closing}</p></div>` : ""}` : ""}

      ${report.apartment && v.coOwnership ? html`${chapter(next(), CH[5])}<div class="report-box"><div class="report-highlights">${v.coOwnership.cards.map((k) => html`<article>${icon(k.icon)}<strong>${k.title}</strong>${prose(k.text)}${k.uncertain ? html`<small>Nog te verduidelijken</small>` : ""}</article>`)}</div>
        ${report.apartment.groups?.filter((g) => g.signals.length && g.title !== "Financiële onzekerheden").map((g) => html`<article><strong>${g.title}</strong><ul>${g.signals.map((i) => html`<li>${i}</li>`)}</ul></article>`)}
        <h3>${report.v236?.questionsTitle ?? "Vragen voor de verkoper of syndicus"}</h3><ol>${v.coOwnership.questions.map((i) => html`<li>${i}</li>`)}</ol><h4>${report.v236?.checklistTitle ?? "Aankoopchecklist"}</h4><ul>${v.coOwnership.checklist.map((i) => html`<li>${i}</li>`)}</ul></div>` : ""}

      ${chapter(next(), CH[6])}
      ${c.plan.order.map((k) => planBlock[k])}

      ${chapter(next(), CH[7])}
      <div class="report-box report-recommendation report-recommendation--personal">
        ${rec.safetyFirst ? html`<p class="report-danger">Volg eerst het veiligheidsadvies bovenaan dit rapport. Een Woningscan vervangt geen onmiddellijke veiligheidsmaatregel.</p>` : ""}
        <h3>${rec.title}</h3><h4 class="report-advice-label">${report.v236?.adviceLabel ?? "Waarom deze dienst?"}</h4>${prose(rec.motivation)}
        ${c.focus.length && rec.productId ? html`<h4 class="report-advice-label">Wat we ter plaatse bekijken</h4><ul class="report-benefits">${c.focus.slice(0, 5).map((f) => html`<li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"></path></svg>${f.charAt(0).toUpperCase() + f.slice(1)}</li>`)}</ul>` : ""}
        ${rec.gains || rec.benefits.length ? html`<h4 class="report-advice-label">Concrete meerwaarde</h4>` : ""}${rec.gains ? html`<p>${rec.gains}</p>` : ""}<ul class="report-benefits">${rec.benefits.map((b) => html`<li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"></path></svg>${b}</li>`)}</ul>
        ${rec.price !== null ? html`<p class="report-price">${formatEuro(rec.price)} <small>${VAT_LABEL}</small>${rec.availability === "coming_soon" ? html` <small>Binnenkort beschikbaar</small>` : ""}</p>` : ""}
        ${rec.drone ? html`<details @toggle=${(e: Event) => { if ((e.currentTarget as HTMLDetailsElement).open) track("quickscan_drone_info_view", payload); }}><summary>Optioneel: drone-dakscreening + ${formatEuro(rec.drone.price)} ${VAT_LABEL}</summary><p>${rec.drone.text}</p><p class="report-small">${rec.drone.condition} De optie staat standaard uit; u kiest ze zelf in het aanvraagformulier.</p></details>` : ""}
        <div class="button-row no-print">${cta ? html`<a class="button" href=${cta} @click=${() => track("quickscan_recommendation_cta_click", payload)}>${rec.ctaLabel}</a>` : rec.productId ? html`<button class="button" disabled>${rec.ctaLabel}</button>` : ""}<a class="button button--outline" href=${rec.infoPath} @click=${() => track("quickscan_recommendation_compare_click", payload)}>${rec.infoLabel}</a></div>
        ${rec.secondary ? html`<p>${rec.secondary.text} <a href=${withReportRef(rec.secondary.path, reportNumber)} @click=${() => track("quickscan_recommendation_secondary_click", { item_id: rec.secondary?.productId, reason_code: rec.reasonCode })}>${rec.secondary.name} (${formatEuro(rec.secondary.price)})</a></p>` : ""}
        ${rec.limitation ? html`<p class="report-small">${recommendationScope234(rec.limitation)}</p>` : ""}${rec.price !== null ? html`<p class="report-small">${rec.priceNote}</p>` : ""}
      </div>

      <div class="report-about"><p class="eyebrow">${String(next()).padStart(2, "0")} · ${CH[8]}</p><p class="report-small">${report.limits}</p></div>
    </div><footer><span>Bouwkundige expertise voor een zekere woning</span><span>${reportNumber}</span></footer></section>
  </div>`;
}
