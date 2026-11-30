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
  assert.ok(component.questions.some((question) => question.id === "V01"));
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
  assert.ok(visited.indexOf("V01") > visited.indexOf("Q46"));

  storage.set(SESSION_KEY, JSON.stringify({ stage: "review", answers, index: 0, currentId: "Q46", startedAt: 1 }));
  const resumed = create();
  resumed.firstRender();
  assert.equal(resumed.stage, "questions");
  assert.equal(resumed.currentId, "Q46");
});
