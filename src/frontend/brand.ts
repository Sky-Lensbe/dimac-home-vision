import { BRAND, brandAssetUrl } from '../../supabase/functions/_shared/brand/assets.js';
import { html } from './shared';

/** Reusable markup keeps the image untransformed; reflection lives above it, never behind it. */
export function brandHome() {
  return html`<a class="brand" href="/" aria-label="Dimac — home"><span class="brand-visual"><img src=${brandAssetUrl(BRAND.web)} width="64" height="64" alt="" /><span class="brand-reflection" aria-hidden="true"></span></span></a>`;
}
export function reportLogo() {
  return html`<img src=${brandAssetUrl(BRAND.web)} width="64" height="64" alt="Dimac" />`;
}
