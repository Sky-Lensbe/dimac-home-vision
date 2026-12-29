import { test } from "node:test";
import assert from "node:assert/strict";
import { SKIP, activeAnswers, isComplete, questionOptions, visibleQuestions } from "../supabase/functions/_shared/quickscan/engine.ts";

// De doorloop van de vragen in de V14.1-schermen (terugkeren naar nieuw toepasselijke vragen, hervatten) is in een echte
// browser gecontroleerd met willekeurige doorlopen (zie docs/v14-activering.md); de regels zelf staan hieronder.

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
