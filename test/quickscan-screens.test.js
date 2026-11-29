import { test } from "node:test";
import assert from "node:assert/strict";
import { SKIP, activeAnswers, buildReport, isComplete, questionOptions, visibleQuestions } from "../supabase/functions/_shared/quickscan/engine.ts";
import { composeReport } from "../supabase/functions/_shared/quickscan/report.ts";
import { ageQuestions, applySharedAge, changeHeatingSelection, questionScreens, screenComplete } from "../src/frontend/quickscan-screens.ts";
import { SESSION_KEY } from "../src/lib/quickscanSession.ts";

function completeAnswers(overrides = {}) {
  let answers = activeAnswers(overrides);
  for (let i = 0; i < 200; i++) {
    const missing = visibleQuestions(answers).find((question) => answers[question.id] === undefined);
    if (!missing) {
      assert.equal(isComplete(answers), true);
      return answers;
    }
    const value = questionOptions(missing, answers)[0].id;
    answers = activeAnswers({ ...answers, [missing.id]: missing.optional && !missing.safety ? SKIP : missing.multi ? [value] : value });
  }
  throw new Error("De synthetische route kon niet worden voltooid.");
}

test("gerelateerde schermen verminderen vervolgstappen zonder vragen of veiligheidscontroles te verliezen", (t) => {
  for (const Q02 of ["open", "appartement"]) {
    const answers = completeAnswers({
      Q02, Q03: "voor1945", Q04: ["dak", "ramen", "elektriciteit"],
      Q04A: ["ramen", "elektriciteit"], H01: ["gas", "warmtepomp"], H01B: "gas", H02: "11-20",
    });
    const questions = visibleQuestions(answers);
    const screens = questionScreens(questions);
    assert.deepEqual(screens.flatMap((screen) => screen.questions).map((question) => question.id).sort(), questions.map((question) => question.id).sort());
    const originalSteps = questions.filter((question) => !/^H02[GMWEHO]$/.test(question.id)).length;
    assert.ok(screens.length + 1 <= originalSteps - 5, `${Q02}: ${originalSteps} losse vragen tegenover ${screens.length + 1} schermen inclusief overzicht`);
    t.diagnostic(`${Q02}: ${originalSteps} losse vragen -> ${screens.length} vraagschermen + 1 overzicht`);
    const heating = screens.find((screen) => screen.id === "verwarming");
    assert.ok(heating.questions.some((question) => question.id === "H02"));
    assert.ok(heating.questions.some((question) => question.id === "H02W"));
    for (const question of questions.filter((question) => question.safety)) {
      assert.ok(screens.some((screen) => screen.questions.includes(question)));
    }
  }
});

test("een gedeelde leeftijd vult originele velden in en afzonderlijk aanpassen wijzigt alleen dat toestel", () => {
  const answers = activeAnswers({ H01: ["gas", "warmtepomp"], H01B: "gas" });
  const heating = questionScreens(visibleQuestions(answers)).find((screen) => screen.id === "verwarming");
  const ages = ageQuestions(heating);
  assert.deepEqual(ages.map((question) => question.id), ["H02", "H02W"]);
  const shared = applySharedAge(answers, ages, "11-20");
  assert.equal(shared.H02, "11-20");
  assert.equal(shared.H02W, "11-20");
  const individual = activeAnswers({ ...shared, H02W: "0-5" });
  assert.equal(individual.H02, "11-20");
  assert.equal(individual.H02W, "0-5");
  assert.throws(() => applySharedAge(answers, ages, "invalid"), /niet geldig/);
  assert.throws(() => applySharedAge(answers, ages, SKIP), /niet geldig/);
});

test("hoofdverwarming wisselen behoudt leeftijden per toestel en verwijdert verdwenen systemen", () => {
  const previous = activeAnswers({ H01: ["gas", "warmtepomp"], H01B: "gas", H02: "gt20", H02W: "0-5" });
  const changed = changeHeatingSelection(previous, { ...previous, H01B: "warmtepomp" });
  assert.equal(changed.H02, "0-5");
  assert.equal(changed.H02G, "gt20");
  assert.equal(changed.H02W, undefined);
  const restored = changeHeatingSelection(changed, { ...changed, H01B: "gas" });
  assert.equal(restored.H02, "gt20");
  assert.equal(restored.H02W, "0-5");
  const single = changeHeatingSelection(changed, { ...changed, H01: ["gas"] });
  assert.equal(single.H02, "gt20");
  assert.equal(single.H01B, undefined);
  assert.equal(single.H02W, undefined);
  assert.equal(activeAnswers({ H01: ["gas"], H02W: "gt20" }).H02W, undefined);
});

test("een tweede systeem toevoegen behoudt de bestaande leeftijd; overslaan wordt nooit hoofdleeftijd", () => {
  const single = activeAnswers({ H01: "gas", H02: "gt20" });
  const multiple = changeHeatingSelection(single, { ...single, H01: ["gas", "warmtepomp"] });
  assert.equal(multiple.H02G, "gt20");
  assert.equal(multiple.H02, undefined);
  const selected = changeHeatingSelection(multiple, { ...multiple, H01B: "gas" });
  assert.equal(selected.H02, "gt20");
  const skipped = activeAnswers({ ...selected, H02W: SKIP });
  const changed = changeHeatingSelection(skipped, { ...skipped, H01B: "warmtepomp" });
  assert.equal(changed.H02, undefined);
  assert.equal(changed.H02G, "gt20");
});

test("een scherm is pas klaar na alle toepasselijke antwoorden, inclusief veiligheid", () => {
  const answers = completeAnswers({ H01: ["gas", "warmtepomp"], H01B: "gas", H02: "11-20" });
  const heating = questionScreens(visibleQuestions(answers)).find((screen) => screen.id === "verwarming");
  assert.equal(screenComplete(heating, answers), true);
  assert.equal(screenComplete(heating, { ...answers, H02: undefined }), false);
  assert.equal(screenComplete(heating, { ...answers, H03: [] }), false);
  assert.equal(screenComplete(heating, { ...answers, Q42: SKIP }), false);
  assert.equal(screenComplete(heating, { ...answers, H02W: "invalid" }), false);
  assert.equal(screenComplete(heating, { ...answers, H02W: SKIP }), true);
});

test("nevensysteemleeftijden veranderen geen technische scores, veiligheid of productadvies", () => {
  const answers = completeAnswers({ H01: ["gas", "warmtepomp"], H01B: "gas", H02: "11-20" });
  const baseline = buildReport(answers);
  const recommendation = composeReport(answers).v23.recommendation;
  assert.equal(typeof baseline.scoreInternal, "number");
  assert.equal(Object.keys(baseline.domainScores).length, 5);
  assert.ok(recommendation);
  for (const H02W of ["0-5", "gt20", "onbekend", SKIP]) {
    const changed = { ...answers, H02W };
    const result = buildReport(changed);
    assert.deepEqual(result.domainScores, baseline.domainScores);
    assert.equal(result.scoreInternal, baseline.scoreInternal);
    assert.deepEqual(result.category, baseline.category);
    assert.deepEqual(result.safety, baseline.safety);
    assert.deepEqual(composeReport(changed).v23.recommendation, recommendation);
  }
});

test("vragenlijstnavigatie vangt eerdere nieuwe vragen op en laat gericht aanpassen en hervatten toe", async () => {
  const registry = new Map();
  globalThis.HTMLElement = class { attachShadow() { this.shadowRoot = {}; } };
  globalThis.customElements = { get: (name) => registry.get(name), define: (name, element) => registry.set(name, element) };
  globalThis.document = {
    querySelector: () => ({ textContent: ":host { display: block; }" }),
    createTreeWalker: () => ({}), createComment: () => ({}),
  };
  globalThis.CSSStyleSheet = class { replaceSync() {} async replace() {} };
  process.env.SUPABASE_URL = "https://supabase.example.test";
  process.env.SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test";
  globalThis.location = new URL("https://dimac.example.test/quickscan");
  const storage = new Map();
  globalThis.sessionStorage = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: (key) => storage.delete(key),
  };
  Object.defineProperty(globalThis, "localStorage", { value: globalThis.sessionStorage, configurable: true });
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: true, text: async () => "" });
  try {
    const { loadRouteStyles } = await import("../src/frontend/shared.ts");
    await loadRouteStyles("quickscan");
    await import("../src/frontend/elements/quickscan.ts");
    const { supabase } = await import("../src/integrations/supabase/client.ts");
    await supabase.auth.initialize();
    globalThis.window = { scrollTo() {}, dataLayer: [], addEventListener() {}, removeEventListener() {} };
    const Component = registry.get("dimac-quickscan");
    Component.prototype.requestRender = () => {};
    const component = new Component();
    component.answers = completeAnswers({ H01: ["gas", "warmtepomp"], H01B: "gas", H02: "11-20" });
    component.stage = "questions";
    component.currentId = "H01";
    const missingAge = { ...component.answers };
    delete missingAge.H02;
    component.answers = missingAge;
    component.advance();
    assert.equal(component.currentId, "H01");
    assert.equal(component.stage, "questions");
    component.select("gt20", "H02");
    const firstId = "Q43";
    delete component.answers[firstId];
    const laterId = component.screens.at(-1).questions[0].id;
    component.currentId = laterId;
    component.advance();
    assert.equal(component.currentId, firstId);
    assert.equal(component.catchUp, true);
    component.select("nee", firstId);
    component.advance();
    assert.equal(component.stage, "review");
    component.finishReview();
    assert.equal(component.stage, "preview");
    component.reviewAnswers();
    component.editQuestion("H02");
    assert.equal(component.screen.id, "verwarming");
    component.select("6-10", "H02");
    component.advance();
    assert.equal(component.stage, "review");
    assert.equal(component.answers.H02, "6-10");
    component.editQuestion("H02W");
    component.back();
    assert.equal(component.stage, "review");

    component.editQuestion("H02W");
    const resumed = new Component();
    resumed.firstRender();
    assert.equal(resumed.currentId, "H02W");
    const saved = JSON.parse(sessionStorage.getItem(SESSION_KEY));
    delete saved.currentId;
    saved.index = resumed.questions.findIndex((question) => question.id === "H02");
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(saved));
    const legacy = new Component();
    legacy.firstRender();
    assert.equal(legacy.currentId, "H02");

    const dynamic = new Component();
    dynamic.answers = completeAnswers({ Q04: ["geen"] });
    assert.equal(dynamic.questions.some((question) => question.id === "V01"), false);
    dynamic.stage = "questions";
    dynamic.currentId = "Q46";
    dynamic.select("isolatie", "Q46");
    assert.equal(dynamic.currentId, "Q46");
    assert.ok(dynamic.questions.some((question) => question.id === "V01"));
    const visited = [];
    for (let i = 0; i < 100 && dynamic.stage === "questions"; i++) {
      visited.push(dynamic.screen.id);
      for (let j = 0; j < 30; j++) {
        const missing = dynamic.screen.questions.find((question) => activeAnswers(dynamic.answers)[question.id] === undefined);
        if (!missing) break;
        dynamic.select(missing.optional && !missing.safety ? SKIP : questionOptions(missing, dynamic.answers)[0].id, missing.id);
      }
      dynamic.advance();
    }
    assert.equal(dynamic.stage, "review");
    assert.ok(visited.indexOf("V01") > visited.indexOf("Q46"));
  } finally {
    const { supabase } = await import("../src/integrations/supabase/client.ts");
    await supabase.auth.stopAutoRefresh();
    globalThis.fetch = originalFetch;
  }
});
