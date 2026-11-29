import { getDevelopment } from "../../data/developments";
import { track } from "../../lib/analytics";
import { projectCards } from "../project-cards";
import { PublicElement, customElement, hero, html, repeat, section } from "../shared";

export const page = { path: "/projecten", kind: "project-detail" };

@customElement("dimac-page-project-detail")
class DimacPageProjectDetail extends PublicElement {
  render() {
    const slug = document.documentElement.dataset.projectSlug;
    if (!slug) throw new Error("The project slug is missing.");
    const project = getDevelopment(slug);
    if (!project) return html`${hero("Project niet gevonden", "Dit project bestaat niet (meer).", "Bekijk onze andere projecten.")}${section("Terug naar overzicht", "Onze projecten", projectCards())}`;
    track("view_project", { page_type: "project", item_id: project.slug });
    return html`
    ${hero([project.type, project.location, project.status].filter(Boolean).join(" · "), project.name, project.summary ?? "")}
    ${project.cover ? html`<div class="container detail-cover"><img src=${project.cover} alt=${project.coverAlt} /></div>` : ""}
    <section class="section"><div class="container">
      <div class="project-detail__facts">${[
            ["Oorspronkelijke situatie", project.originalSituation],
            ["Ontwikkelingsvisie", project.vision],
            ["Resultaat", project.result],
          ].filter(([, value]) => value).map(([title, text]) => html`<div><h2 class="eyebrow">${title}</h2><p>${text}</p></div>`)}
        ${project.interventions?.length ? html`<div><h2 class="eyebrow">Technische en esthetische ingrepen</h2><ul>${project.interventions.map((item) => html`<li>— ${item}</li>`)}</ul></div>` : ""}
      </div>
      ${project.gallery?.length ? html`<div class="gallery">${repeat(project.gallery, (image) => image.src, (image) => html`<figure><img src=${image.src} alt=${image.alt} loading="lazy" /></figure>`)}</div>` : ""}
      ${project.video ? html`<video src=${project.video} controls preload="metadata"></video>` : ""}
      <a class="text-link" href="/projecten">← Alle projecten</a>
    </div></section>
    `;
  }
}

