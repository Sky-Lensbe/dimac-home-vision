import { test } from "node:test";
import assert from "node:assert/strict";
import { Body } from "../../supabase/functions/contact-submit/validation.ts";
import { DRONE_PRICE, getPackage, parseScanParams, scanTotal } from "../data/woningscan.ts";
import { isComplete, privateSignals, QUESTION_MAP, questionOptions } from "../../supabase/functions/_shared/quickscan/engine.ts";
import { assertAllowedRecipient, reportMailEnvelope, TEST_ALLOWLIST } from "../../supabase/functions/_shared/quickscan/mail-policy.ts";
import { persistQuickscan, reportNumberFor, UNCERTAIN_ERROR } from "../../supabase/functions/_shared/quickscan/persist.ts";

test("contactformulier weigert ontvanger, prijs en ingevulde honeypot", () => {
  const contact = {
    id: "e47b6ce2-7050-4651-bb5b-65319ffb1c30",
    type: "contact", name: "Test", email: "test@example.com",
    message: "Vraag", website: "", startedAt: 1795510000000,
  };
  assert.equal(Body.safeParse(contact).success, true);
  assert.equal(Body.safeParse({ ...contact, to: "other@example.com" }).success, false);
  assert.equal(Body.safeParse({ ...contact, price: 1 }).success, false);
  assert.equal(Body.safeParse({ ...contact, website: "bot" }).success, false);
});

test("Woningscan-totaal gebruikt de catalogus en weigert online pakketten", () => {
  const scan = getPackage("woningscan");
  assert.ok(scan);
  assert.equal(scanTotal(scan.id, false), scan.price);
  assert.equal(scanTotal(scan.id, true), scan.price + DRONE_PRICE);
  assert.throws(() => scanTotal("quickscan", true));
});

test("rapportreferentie in aanvraagparameters accepteert geen persoonlijke gegevens", () => {
  assert.equal(parseScanParams(new URLSearchParams("rapport=QS-20261029-ABCDEF12")).rapport, "QS-20261029-ABCDEF12");
  assert.equal(parseScanParams(new URLSearchParams("rapport=test@example.com")).rapport, null);
});

test("Quickscan houdt gemeenschappelijke vochtsignalen buiten privatieve antwoorden", () => {
  const common = { Q02: "appartement", Q24: "vochtplekken", Q25A: ["gemkelder"], Q30: "geen" };
  assert.deepEqual(privateSignals(common), { Q02: "appartement", Q30: "geen" });
  const mixed = { ...common, Q25A: ["gemkelder", "badkamer"] };
  assert.deepEqual(privateSignals(mixed), mixed);
  assert.equal(isComplete({}), false);
});

test("keuze hoofdverwarming bevat alleen geselecteerde systemen", () => {
  const options = questionOptions(QUESTION_MAP.H01B, { H01: ["gas", "warmtepomp"] });
  assert.deepEqual(options.map((option) => option.id), ["gas", "warmtepomp"]);
});

test("testmail blijft beperkt tot de allowlist", () => {
  assert.deepEqual(reportMailEnvelope("customer@example.com", "test"), { to: [TEST_ALLOWLIST[0]] });
  assert.throws(() => assertAllowedRecipient("customer@example.com", "test"));
  assert.doesNotThrow(() => assertAllowedRecipient(TEST_ALLOWLIST[0], "test"));
});

test("identieke Quickscan-invoer geeft een stabiel rapportnummer", async () => {
  const start = Date.UTC(2026, 9, 29);
  const first = await reportNumberFor(" TEST@example.com ", start, { b: "2", a: "1" });
  const second = await reportNumberFor("test@example.com", start, { a: "1", b: "2" });
  assert.match(first, /^QS-20261029-[A-F0-9]{8}$/);
  assert.equal(first, second);
  assert.notEqual(first, await reportNumberFor("test@example.com", start, { a: "changed", b: "2" }));
});

test("onbevestigde opslag wordt niet als succes gemeld", async () => {
  const input = {
    reportNumber: "QS-20261029-ABCDEF12",
    lead: {}, responses: [], report: {}, snapshot: { version: 1 }, events: [],
  };
  const db = {
    register: async () => ({ data: null, error: null }),
    findReport: async () => ({ data: null, error: null }),
  };
  assert.deepEqual(await persistQuickscan(db, input), {
    ok: false, status: 503, error: UNCERTAIN_ERROR, uncertain: true,
  });
  db.findReport = async () => ({ data: { report_snapshot: input.snapshot }, error: null });
  assert.deepEqual(await persistQuickscan(db, input), {
    ok: true, duplicate: true, snapshot: input.snapshot,
  });
});
