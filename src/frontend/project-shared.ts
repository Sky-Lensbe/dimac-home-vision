import developmentManifest from "../projects.json" with { type: "json" };
import { html, repeat } from "./shared";

type Development = {
  slug: string;
  name: string;
  location: string;
  type?: string;
  status?: string;
  gallery?: { src: string; alt: string }[];
  video?: string;
  summary?: string;
  originalSituation?: string;
  vision?: string;
  interventions?: string[];
  result?: string;
} & ({ cover: string; coverAlt: string } | { cover?: never; coverAlt?: never });

export const developments: Development[] = developmentManifest;

export function getDevelopment(slug?: string) {
  return developments.find((development) => development.slug === slug);
}

export function projectCards(items = developments) {
  return html`
    <div class="project-grid">
      ${repeat(
        items,
        (project) => project.slug,
        (project) => html`
          <a class="project-card" href="/projecten/${project.slug}">
            <div class="project-card__image">
              ${project.cover
                ? html`<img
                    src=${project.cover}
                    alt=${project.coverAlt}
                    loading="lazy"
                  />`
                : html`<span>Projectbeeld · ${project.location}</span>`}
            </div>
            <div class="project-card__body">
              <div class="project-card__meta">
                ${project.type
                  ? html`<span>${project.type}</span
                      ><span aria-hidden="true">·</span>`
                  : ""}<span>${project.location}</span>${project.status
                  ? html`<span class="project-card__status"
                      >${project.status}</span
                    >`
                  : ""}
              </div>
              <h3>${project.name}</h3>
              ${project.summary ? html`<p>${project.summary}</p>` : ""}
              <span class="project-card__link">Bekijk project →</span>
            </div>
          </a>
        `,
      )}
    </div>
  `;
}
