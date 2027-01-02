// Publieke site. De beheerpagina importeert deze module niet.
// De Google-tag heeft een eigen wachtrij en kan geen eerdere dataLayer-events uitlezen.
const lifetime = 180 * 24 * 60 * 60;
const preference = "dimac-statistics-v1";
const internal = "dimac-internal";
const noop = { available: false, page() {}, event() {} };
const allowed = new Set(["quickscan_start", "quickscan_result_preview", "phone_click"]);

export function eventFields(name, payload = {}) {
  if (allowed.has(name)) return {};
  if (name === "quickscan_step_view" && Number.isInteger(payload.value)
      && payload.value > 0 && payload.value <= 99) return { step_number: payload.value };
  return null;
}

export function preferenceValue(raw, now) {
  try {
    const { answer, until } = JSON.parse(raw);
    if ((answer === "yes" || answer === "no") && Number.isFinite(until) &&
        until > now && until <= now + lifetime * 1000) return answer;
  } catch { /* Geen opgeslagen keuze. */ }
  return null;
}

export function isInternal(url) {
  const { pathname, searchParams } = url;
  return /^\/(admin|beheer|test)(\/|$)/i.test(pathname)
    || searchParams.get("versie") === "nieuw"
    || searchParams.get("statistieken") === "uit";
}

function read() {
  try { return preferenceValue(localStorage.getItem(preference), Date.now()); }
  catch { return null; }
}

function referrerOrigin(href) {
  try {
    const url = new URL(href);
    if (url.protocol === "https:" || url.protocol === "http:") return url.origin + "/";
  } catch { /* Geen geldige herkomst. */ }
  return "";
}

function clearCookies() {
  try {
    for (const pair of document.cookie.split(";")) {
      const key = pair.trim().split("=")[0];
      if (!/^_ga(?:_[a-z0-9_]+)?$/i.test(key)) continue;
      for (const domain of ["", "; Domain=dimac.be", "; Domain=" + location.hostname]) {
        document.cookie = key + "=; Max-Age=0; Path=/; Secure; SameSite=Lax" + domain;
      }
    }
  } catch { /* De browser kan cookies blokkeren. */ }
}

function makePanel(choose) {
  const host = document.createElement("div");
  host.id = "dimac-cookie-choice";
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `
    <style>
      :host { position:fixed; z-index:9998; right:16px; bottom:max(16px,env(safe-area-inset-bottom));
        width:min(402px,calc(100vw - 32px)); color:#151a20; text-align:left; font:14px/1.5 Manrope,Arial,sans-serif; }
      :host([hidden]),:host([inert]) { display:none !important }
      section { padding:20px; background:white; border:1px solid #dfe1e4; border-radius:18px;
        max-height:72dvh; overflow:auto; box-shadow:0 10px 40px #10172235 }
      h2 { font-size:17px; margin:0; letter-spacing:-.3px }
      h2::before { content:""; display:inline-block; width:8px; height:8px; margin-right:8px;
        border-radius:50%; background:#ed6c0d; vertical-align:2px }
      p { margin:8px 0 } a { color:inherit; text-underline-offset:3px }
      .links { margin:12px 0; font-size:13px }
      .choice { font-weight:700; font-size:13px }
      div { display:flex; gap:8px; flex-wrap:wrap }
      button { flex:1 1 98px; min-height:44px; cursor:pointer; padding:9px; font:inherit;
        font-weight:700; color:#fff; background:#1b222a; border:0; border-radius:9px }
      button:hover { background:#394451 }
      :focus-visible { outline:3px solid #bb4c00; outline-offset:2px }
      @media print { :host { display:none } }
    </style>
    <section role="region" aria-labelledby="cookie-title">
      <h2 id="cookie-title">Cookies voor statistieken</h2>
      <p>Met uw toestemming gebruikt DIMAC Google Analytics om de website te verbeteren.
      We meten paginabezoeken, klikken op de belknop en stappen in de Quickscan.
      Uw antwoorden gaan niet naar Google.</p>
      <p>Ook als u weigert, werkt de hele site. U kunt uw toestemming altijd intrekken via <strong>Cookiekeuze</strong>.</p>
      <p class="links"><a href="/cookies/">Cookiebeleid</a> · <a href="/privacy/">Privacyverklaring</a></p>
      <p class="choice" hidden></p>
      <div><button type="button" value="no">Weigeren</button><button type="button" value="yes">Toestaan</button></div>
    </section>`;
  for (const button of root.querySelectorAll("button")) button.onclick = () => choose(button.value);
  document.body.append(host);
  return host;
}

export function initAnalytics(id, production, firstUrl) {
  if (!production || !/^G-[A-Z0-9]{6,20}$/.test(id) || location.protocol !== "https:" ||
      location.port || !["dimac.be", "www.dimac.be"].includes(location.hostname)) return noop;
  function excluded() {
    try {
      if (isInternal(new URL(location.href))) sessionStorage.setItem(internal, "1");
      return sessionStorage.getItem(internal) === "1";
    } catch { return true; }
  }
  if (firstUrl && isInternal(firstUrl)) {
    try { sessionStorage.setItem(internal, "1"); } catch { /* Geen meting zonder sessieopslag. */ }
    return noop;
  }
  if (excluded()) return noop;
  const disable = "ga-disable-" + id;
  let panel, current, previous, lastStep, expiry;
  let started = false, loaded = false, enabled = false;
  function gtag() { window.dimacStats.push(arguments); }

  function stop(clean) {
    window[disable] = true;
    enabled = false;
    previous = lastStep = null;
    clearTimeout(expiry);
    if (clean) {
      // Ook een nog ladende tag mag de oude wachtrij niet alsnog verwerken.
      if (started && !loaded) window.dimacStats.length = 0;
      clearCookies();
    }
  }
  function check() {
    if (excluded() || document.querySelector("#lock12")) {
      if (panel) panel.hidden = true;
      stop(false);
      return false;
    }
    return true;
  }
  function load() {
    if (loaded || (started && window.dimacStats.length)) return;
    if (!started) window.dimacStats = [];
    gtag("consent", "default", { analytics_storage: "denied", ad_storage: "denied",
      ad_user_data: "denied", ad_personalization: "denied" });
    gtag("consent", "update", { analytics_storage: "granted" });
    gtag("js", new Date());
    gtag("config", id, {
      send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
      cookie_update: false, cookie_expires: lifetime, cookie_flags: "SameSite=Lax;Secure",
      page_location: current.url, page_title: current.title, page_referrer: referrerOrigin(document.referrer)
    });
    if (started) return;
    started = true;
    const script = document.createElement("script");
    script.onload = () => { loaded = true; };
    script.async = true;
    script.referrerPolicy = "no-referrer";
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + id + "&l=dimacStats";
    document.head.append(script);
  }
  function pageview() {
    if (!current || !enabled || previous === current.url) return;
    window[disable] = false;
    load();
    const context = { page_location: current.url, page_title: current.title,
      page_referrer: previous || referrerOrigin(document.referrer) };
    gtag("set", context);
    gtag("event", "page_view", { ...context, send_to: id });
    previous = current.url;
    lastStep = null;
  }
  function showChoice() {
    if (!panel) panel = makePanel(choose);
    const status = panel.shadowRoot.querySelector(".choice");
    const answer = read();
    status.hidden = !answer;
    status.textContent = answer === "yes" ? "U hebt statistische cookies toegestaan."
      : answer === "no" ? "U hebt statistische cookies geweigerd." : "";
    panel.hidden = false;
  }
  // Controleer ook een ingetrokken keuze in een andere tab en na herstel uit de browsercache.
  function sync() {
    if (!check()) return;
    const answer = read();
    if (answer !== "yes") stop(enabled || started);
    if (panel && answer) panel.hidden = true;
    if (!current) return;
    if (!answer) showChoice();
    if (answer === "yes") {
      enabled = true;
      pageview();
      clearTimeout(expiry);
      let until;
      try { until = JSON.parse(localStorage.getItem(preference))?.until; }
      catch { stop(true); return; }
      if (until) expiry = setTimeout(sync, Math.min(2147483647, Math.max(1, until - Date.now())));
    }
  }
  function choose(answer) {
    if (answer === "no") stop(true);
    try {
      localStorage.setItem(preference, JSON.stringify({ answer, until: Date.now() + lifetime * 1000 }));
      sync();
    } catch {
      stop(true);
      panel.hidden = true;
    }
  }
  function event(name, payload) {
    if (!enabled || !current || !check()) return;
    if (read() !== "yes") { stop(true); return; }
    const fields = eventFields(name, payload);
    if (!fields) return;
    if (fields.step_number) {
      if (lastStep === fields.step_number) return;
      lastStep = fields.step_number;
    }
    if (name === "quickscan_start") lastStep = null;
    gtag("event", name, { send_to: id, ...fields, page_location: current.url, page_title: current.title });
  }
  document.addEventListener("click", e => {
    if (e.target.closest?.("[data-analytics-settings]") && check()) {
      showChoice();
      requestAnimationFrame(() => panel.shadowRoot.querySelector("button")?.focus());
    }
    if (e.target.closest?.('a[href^="tel:"]')) event("phone_click");
  }, true);
  window.addEventListener("storage", e => { if (!e.key || e.key === preference) sync(); });
  window.addEventListener("pageshow", e => { if (e.persisted) sync(); });
  return {
    available: true, event,
    page(path, title) {
      // De router geeft uitsluitend bekende, vaste paden door, zonder parameters of fragment.
      if (!check()) return;
      if (!path || !/^\/[a-z0-9/-]*$/i.test(path) || path.includes("//") ||
          /^\/(?:admin|beheer|test|woningscan\/aanvraag)(?:\/|$)/i.test(path)) {
        current = null;
        stop(false);
        return;
      }
      current = { url: location.origin + path, title };
      sync();
    }
  };
}
