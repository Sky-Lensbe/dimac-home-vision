/**
 * Offerteformulier van het V11-ontwerp, aangesloten op de bestaande aanvraagverwerking (contact-submit).
 * Geen proefmelding en geen bestandsveld: er bestaat geen veilige upload, dus foto's volgen later per e-mail.
 */
import { COMPANY } from "../../lib/constants";
import { html } from "../shared";
import { arrow, label, paths, rise } from "./core";
import { categories, groupOf } from "./data";

export function offer(preselected?: string) {
  return html`<section id="offerte" class="wrap sand split5"><div>${label("Gratis en vrijblijvend")}<h2>Vertel ons over <em>uw plannen.</em></h2><p>We nemen persoonlijk contact met u op om uw project te bespreken en een plaatsbezoek af te spreken.</p><div class="calls"><a href=${COMPANY.phoneHref}>${COMPANY.phone} ${rise}</a><a href="mailto:${COMPANY.email}">${COMPANY.email} ${rise}</a></div></div>
 <form id="request" novalidate>
 <label class="wide">Voor- en achternaam<input autocomplete="name" name="name" required maxlength="200"></label>
 <label>Telefoonnummer<input type="tel" autocomplete="tel" name="phone" required maxlength="200"></label>
 <label>E-mailadres<input type="email" autocomplete="email" name="email" required maxlength="255"></label>
 <label>Postcode<input inputmode="numeric" name="postcode" autocomplete="postal-code" required maxlength="4" title="Vul vier cijfers in"></label>
 <label>Gemeente<input name="town" autocomplete="address-level2" required maxlength="190"></label>
 <div class="wide"><div class="fieldlabel">Gewenste werkzaamheden</div><div id="picked"></div>
 <details id="selectwork"><summary>Werkzaamheden kiezen</summary><div>${categories.map((category, i) => html`<fieldset><legend>${category.name}</legend>${groupOf(i).map((service) => html`<label><input type="checkbox" name="work" value=${service.slug} ?checked=${preselected === service.slug}>${service.title}</label>`)}</fieldset>`)}<label><input type="checkbox" name="work" value="anders">Andere werkzaamheden</label></div><button type="button" class="thin" id="done">Keuze bevestigen</button></details><div role="alert" id="need"></div></div>
 <label class="wide">Korte omschrijving (optioneel)<textarea rows="3" name="description" maxlength="3500"></textarea></label>
 <label class="sr">Website<input name="website" tabindex="-1" autocomplete="off"></label>
 <div class="wide demo">Foto’s of plannen hoeft u nu niet mee te sturen. U bezorgt ze ons na het eerste contact per e-mail via <a href="mailto:${COMPANY.email}">${COMPANY.email}</a>.</div>
 <div class="wide demo">Uw gegevens worden gebruikt om uw aanvraag te beantwoorden. Lees ons <a href=${paths.privacy}>privacybeleid</a>.</div>
 <button type="submit" class="cta wide"><span>Offerte aanvragen</span> ${arrow}</button>
 <div class="wide" id="formStatus" role="status" aria-live="polite"></div>
 </form><div hidden id="thanks" role="status" tabindex="-1"><h3>Uw aanvraag is geregistreerd.</h3><p></p><button class="thin" id="again">Nog een aanvraag versturen ${arrow}</button></div></section>`;
}
