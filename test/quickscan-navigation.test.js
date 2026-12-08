import { test } from "node:test";
import assert from "node:assert/strict";
import { SKIP, activeAnswers, isComplete, questionOptions, visibleQuestions } from "../supabase/functions/_shared/quickscan/engine.ts";
import { SESSION_KEY } from "../src/lib/quickscanSession.ts";

test("losse vragen vangen nieuw toepasselijke eerdere vragen op en hervatten opgeslagen voortgang", async () => {
  const registry = new Map();
  globalThis.HTMLElement = class { attachShadow() { this.shadowRoot = {}; } };
  globalThis.customElements = { get: (name) => registry.get(name), define: (name, element) => registry.set(name, element) };
  globalThis.document = { querySelector: () => ({ textContent: ":host { display: block; }" }), createTreeWalker: () => ({}), createComment: () => ({}) };
  globalThis.CSSStyleSheet = class { replaceSync() {} async replace() {} };
  process.env.SUPABASE_URL = "https://supabase.example.test";
  process.env.SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test";
  const storage = new Map();
  globalThis.sessionStorage = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: (key) => storage.delete(key),
  };
  const { loadRouteStyles } = await import("../src/frontend/shared.ts");
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: true, text: async () => "" });
  await loadRouteStyles("quickscan");
  globalThis.fetch = originalFetch;
  await import("../src/frontend/elements/quickscan.ts");
  globalThis.window = { scrollTo() {}, dataLayer: [] };
  const Component = registry.get("dimac-quickscan");
  const create = () => Object.assign(new Component(), { stage: "questions", startedAt: 1, requestRender() {}, setRobots() {} });
  let answers = activeAnswers({ Q04: ["geen"] });
  for (let i = 0; i < 200; i++) {
    const missing = visibleQuestions(answers).find((question) => answers[question.id] === undefined);
    if (!missing) break;
    const value = questionOptions(missing, answers)[0].id;
    answers = activeAnswers({ ...answers, [missing.id]: missing.optional && !missing.safety ? SKIP : missing.multi ? [value] : value });
  }
  assert.equal(isComplete(answers), true);
  const component = create();
  component.answers = answers;
  component.currentId = "Q46";
  component.select("isolatie");
  // 2.3.6 (vragen): ventilatie is standaard bevraagd en staat vóór de renovatieplannen.
  const order = component.questions.map((question) => question.id);
  assert.ok(order.indexOf("V01") >= 0 && order.indexOf("V01") < order.indexOf("Q46"));
  const visited = [];
  for (let i = 0; i < 200 && component.stage === "questions"; i++) {
    const q = component.questions[component.questionIndex];
    visited.push(q.id);
    if (activeAnswers(component.answers)[q.id] === undefined) {
      if (q.optional && !q.safety) {
        component.skip();
        continue;
      }
      component.select(questionOptions(q, component.answers)[0].id);
    }
    component.advance();
  }
  assert.equal(component.stage, "preview");
  assert.ok(!visited.includes("V01") || visited.indexOf("V01") < visited.indexOf("Q46"));

  storage.set(SESSION_KEY, JSON.stringify({ stage: "review", answers, index: 0, currentId: "Q46", startedAt: 1 }));
  const resumed = create();
  resumed.firstRender();
  assert.equal(resumed.stage, "questions");
  assert.equal(resumed.currentId, "Q46");
});

test("2.3.6 (vragen): ventilatie standaard, oude sessie zonder V01 vraagt V01 opnieuw en servervalidatie aanvaardt alleen ontbrekende V01", async () => {
  const { isSubmittable, QUESTIONS } = await import("../supabase/functions/_shared/quickscan/engine.ts");
  const fill = (seed) => { let a = activeAnswers(seed); for (let i = 0; i < 200; i++) { const m = visibleQuestions(a).find((q) => a[q.id] === undefined); if (!m) break; const v = questionOptions(m, a)[0].id; a = activeAnswers({ ...a, [m.id]: m.optional && !m.safety ? SKIP : m.multi ? [v] : v }); } return a; };
  for (const seed of [{ Q02: "open", Q24: "geen", Q46: ["geen"] }, { Q02: "appartement", Q24: "geen", Q46A: ["geen"] }]) {
    const a = fill(seed);
    const ids = visibleQuestions(a).map((q) => q.id);
    assert.ok(ids.includes("V01"), "V01 zonder vocht of plannen");
    assert.ok(ids.indexOf("V01") < ids.indexOf(seed.Q46 ? "Q46" : "Q46A"));
    const { V01, Q39, ...legacy } = a;
    assert.equal(isComplete(legacy), false);
    assert.equal(isSubmittable(legacy), true);
    const { Q41, ...other } = legacy;
    assert.equal(isSubmittable(other), false);
  }
  for (const v of ["natuurlijk", "mechanisch", "geen"]) assert.ok(visibleQuestions({ Q02: "open", V01: v }).some((q) => q.id === "Q39"));
  for (const v of ["onbekend", undefined]) assert.ok(!visibleQuestions({ Q02: "open", ...(v ? { V01: v } : {}) }).some((q) => q.id === "Q39"));
  assert.equal(activeAnswers({ Q02: "open", V01: "onbekend", Q39: "beperkt" }).Q39, undefined, "vervallen Q39 verdwijnt");
  const steps = QUESTIONS.map((q) => q.step);
  assert.deepEqual(steps, [...steps].sort((x, y) => x - y), "stappen lopen oplopend");
  const pos = (id) => QUESTIONS.findIndex((q) => q.id === id);
  for (const id of ["V01", "Q39", "SL01", "RI01", "Q45", "AB02"]) assert.ok(pos(id) < pos("Q46"), id);
  assert.ok(pos("RI01") < pos("Q45") && pos("Q50") === QUESTIONS.length - 1);
});
