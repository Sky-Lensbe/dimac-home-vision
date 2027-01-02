import { test } from "node:test";
import assert from "node:assert/strict";
import { initAnalytics, isInternal, eventFields, preferenceValue } from "../src/lib/ga4.js";

const id = "G-1234567890";

test("alleen de publieke website met een geldige code kan meten", () => {
  assert.equal(initAnalytics("", true).available, false);
  assert.equal(initAnalytics("G-123&url=test", true).available, false);
  assert.equal(initAnalytics(id, false).available, false);
  for (const path of ["/admin", "/admin/quickscan/", "/beheer", "/?statistieken=uit", "/woningscan/quickscan?versie=nieuw"]) {
    assert.equal(isInternal(new URL(path, "https://dimac.be")), true);
  }
  assert.equal(isInternal(new URL("https://dimac.be/renovaties")), false);
});

test("ongeldige en vervallen toestemmingen zijn geen akkoord", () => {
  for (const raw of ["", null, "{}", "true", '{"answer":"yes","until":90}', '{"answer":"yes","until":"999"}']) {
    assert.equal(preferenceValue(raw, 100), null);
  }
  assert.equal(preferenceValue('{"answer":"no","until":101}', 100), "no");
});

test("alleen een numerieke stap, nooit vrije tekst of dossiergegevens", () => {
  const data = { value: 3, item_id: "private", name: "private", email: "private" };
  assert.deepEqual(eventFields("quickscan_step_view", data), { step_number: 3 });
  assert.equal(eventFields("quickscan_step_view", { value: "private" }), null);
  assert.deepEqual(eventFields("quickscan_start", data), {});
  for (const name of ["quickscan_report_generated", "contact_request_saved", "anything", "quickscan_recommendation_shown"]) {
    assert.equal(eventFields(name, data), null);
  }
});

test("toestemming, routewissels, intrekken en uitsluiten zonder echte netwerkcalls", t => {
  const scripts = [], hosts = [], writes = [], listeners = {};
  const buttons = [{value:"no",focus(){}}, {value:"yes"}];
  const status = {};
  const root = { querySelectorAll: () => buttons, querySelector: key => key === ".choice" ? status : buttons[0] };
  const openChoice = () => listeners.click({target:{closest: selector => selector === "[data-analytics-settings]"}});
  const store = () => {
    const data = new Map();
    return {getItem: k => data.get(k) ?? null, setItem: (k,v) => data.set(k,v)};
  };
  const globals = {
    sessionStorage: store(), localStorage: store(), requestAnimationFrame: fn => fn(),
    location: new URL("https://dimac.be/?rapport=private"),
    window: { addEventListener(name, fn) { listeners[name] = fn; } },
    document: {
      referrer: "https://example.org/private?name=private",
      querySelector: () => null,
      get cookie(){ return "_ga=1; _ga_1234567890=2; unrelated=3"; },
      set cookie(val){ writes.push(val); },
      addEventListener(name, fn) { listeners[name] = fn; },
      createElement(tag) {
        return tag === "script" ? {} : {attachShadow: () => root, shadowRoot: root};
      },
      head: { append: s => scripts.push(s) }, body: { append: el => hosts.push(el) }
    }
  };
  t.after(() => buttons[0].onclick?.());
  for (const [k,v] of Object.entries(globals)) {
    const old = Object.getOwnPropertyDescriptor(globalThis, k);
    Object.defineProperty(globalThis, k, {configurable:true, writable:true, value:v});
    t.after(() => old ? Object.defineProperty(globalThis,k,old) : delete globalThis[k]);
  }
  for (const host of ["http://dimac.be", "https://dimac.be:8080", "https://staging.dimac.be", "https://demo.example"]) {
    globalThis.location = new URL(host);
    assert.equal(initAnalytics(id, true).available, false);
  }
  globalThis.location = globals.location;
  const stats = initAnalytics(id, true);
  stats.page("/", "Home");
  stats.event("quickscan_start");
  assert.equal(scripts.length,0);
  assert.equal(hosts.length,1);
  assert.equal(status.hidden,true);
  assert.match(root.innerHTML, /Mag DIMAC cookies gebruiken voor bezoekersstatistieken\?/);
  assert.doesNotMatch(root.innerHTML, /Google/i);
  assert.ok(root.innerHTML.includes('href="/cookies/#events"'));
  assert.match(root.innerHTML, /Cookiebeleid/);
  assert.match(root.innerHTML, /Privacyverklaring/);
  assert.match(root.innerHTML, /Weigeren.*Toestaan/);
  stats.page(null, "Niet gevonden");
  buttons[1].onclick();
  assert.equal(hosts[0].hidden, true);
  assert.equal(scripts.length, 0);
  openChoice();
  assert.equal(hosts[0].hidden, false);
  assert.match(status.textContent,/toegestaan/);
  buttons[0].onclick();
  assert.equal(hosts[0].hidden, true);
  stats.page("/contact", "Contact");
  openChoice();
  assert.equal(status.hidden,false);
  assert.match(status.textContent,/geweigerd/);
  assert.equal(scripts.length,0);
  buttons[1].onclick();
  assert.equal(scripts.length,1);
  scripts[0].onload();
  assert.ok(scripts[0].src.endsWith("id=" + id + "&l=dimacStats"));
  stats.page("/contact", "Contact");
  stats.page("/woningscan/quickscan", "Quickscan");
  stats.event("quickscan_start");
  stats.event("quickscan_step_view", {value:1, answer:"private"});
  stats.event("quickscan_step_view", {value:1});
  stats.event("quickscan_step_view", {value:2});
  stats.event("contact_request_saved", {name:"private"});
  listeners.click({target:{closest: selector => selector.startsWith("a[")}});
  const data = window.dimacStats.map(entry => [...entry]);
  assert.equal(data.find(e => e[0] === "config")[2].send_page_view,false);
  assert.deepEqual(data.filter(e => e[0]==="event").map(e=>e[1]),
    ["page_view","page_view","quickscan_start","quickscan_step_view","quickscan_step_view","phone_click"]);
  assert.ok(!JSON.stringify(data).includes("private"));
  buttons[0].onclick();
  assert.equal(window["ga-disable-" + id],true);
  assert.ok(writes.some(v=>v.startsWith("_ga=")));
  assert.ok(!writes.some(v=>v.includes("unrelated")));
  stats.page("/renovaties","Renovaties");
  assert.equal(window.dimacStats.length, data.length);
  buttons[1].onclick();
  assert.equal(scripts.length,1);
  const n = window.dimacStats.length;
  globalThis.location = new URL("https://dimac.be/admin/quickscan");
  stats.page("/admin/quickscan", "Beheer");
  globalThis.location = globals.location;
  assert.equal(sessionStorage.getItem("dimac-internal"),"1");
  stats.page("/","Home");
  assert.equal(window.dimacStats.length,n);
});
