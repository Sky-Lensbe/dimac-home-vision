/** Gedrag van het offerteformulier: keuze van werkzaamheden, inhoudscontrole en de bestaande aanvraagverwerking. */
import { track } from "../../lib/analytics";
import { COMPANY } from "../../lib/constants";
import { composeOfferRequest } from "../../lib/renovationOffer";
import { html } from "../shared";
import { V11Element, cross, renderInto } from "./core";
import { work } from "./data";

export function wireOffer(el: V11Element, signal: AbortSignal) {
  const form = el.need<HTMLFormElement>("#request"), picker = el.need<HTMLDetailsElement>("#selectwork"), need = el.need("#need");
  const status = el.need("#formStatus"), thanks = el.need("#thanks"), submit = el.need<HTMLButtonElement>('button[type="submit"]', form);
  const allowed = new Map(work.map((service) => [service.slug, service.title] as const));
  const startedAt = Date.now();
  let started = false, requestId = "", previous = "";
  const checked = () => el.all<HTMLInputElement>("[name=work]:checked", form);
  const refresh = () => {
    const chosen = checked();
    renderInto(html`${chosen.map((box) => { const name = box.parentElement?.textContent ?? ""; return html`<button type="button" aria-label="Verwijder ${name}" @click=${() => { box.checked = false; refresh(); }}>${name}${cross}</button>`; })}`, el.need<HTMLElement>("#picked"));
    el.need("summary", picker).textContent = chosen.length ? "Keuze aanpassen" : "Werkzaamheden kiezen";
    if (chosen.length) need.textContent = "";
  };
  refresh();
  picker.addEventListener("change", refresh, { signal });
  el.need("#done").addEventListener("click", () => { picker.open = false; el.need("summary", picker).focus(); }, { signal });
  form.addEventListener("input", () => {
    if (started) return;
    started = true;
    track("renovation_intake_start", { page_type: "renovaties" });
  }, { signal });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    status.textContent = ""; need.textContent = "";
    const values = new FormData(form);
    const composed = composeOfferRequest({
      name: values.get("name"), phone: values.get("phone"), email: values.get("email"), postcode: values.get("postcode"), town: values.get("town"),
      description: values.get("description"), works: checked().map((box) => box.value),
    }, allowed);
    if (composed.ok === false) {
      if (composed.field === "works") { need.textContent = composed.error; picker.open = true; el.need("summary", picker).focus(); }
      else {
        status.textContent = composed.error;
        form.querySelector<HTMLElement>(`[name="${composed.field}"]`)?.focus();
      }
      return;
    }
    const request: Record<string, unknown> = { ...composed.request, startedAt, website: String(values.get("website") ?? "") };
    // Dezelfde inhoud opnieuw versturen houdt hetzelfde kenmerk, zodat de server geen dubbele aanvraag bewaart.
    const signature = JSON.stringify(request);
    if (!requestId || previous !== signature) { requestId = crypto.randomUUID(); previous = signature; }
    request.id = requestId;
    submit.disabled = true;
    const caption = el.need("span", submit), idle = caption.textContent;
    caption.textContent = "Bezig met verzenden…";
    try {
      const { submitRequest } = await import("../../lib/requestSubmission");
      const result = await submitRequest(request);
      if (signal.aborted) return;
      track("renovation_request_saved", { page_type: "renovaties" });
      el.need("p", thanks).textContent = result.ownerStatus === "failed"
        ? "Uw aanvraag is veilig opgeslagen. De e-mailmelding aan DIMAC kon nog niet worden verstuurd."
        : "Uw aanvraag is geregistreerd. Een bevestigingsmail is aangevraagd; controleer ook uw spammap.";
      form.reset(); picker.open = false; refresh();
      form.hidden = true; thanks.hidden = false; thanks.focus(); el.jumpTo("offerte");
    } catch (error) {
      if (signal.aborted) return;
      status.textContent = error instanceof Error ? error.message : `Uw aanvraag kon niet worden bevestigd. Probeer later opnieuw of mail ${COMPANY.email}.`;
    } finally {
      submit.disabled = false;
      caption.textContent = idle;
    }
  }, { signal });
  el.need("#again").addEventListener("click", () => { form.hidden = false; thanks.hidden = true; el.jumpTo("offerte"); }, { signal });
}
