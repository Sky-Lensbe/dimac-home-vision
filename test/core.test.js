import { test } from "node:test";
import assert from "node:assert/strict";
import { validateContact } from "../supabase/functions/contact-submit/validation.ts";
import { validateQuickscan } from "../supabase/functions/quickscan-submit/validation.ts";
import { DRONE_PRICE, getPackage, parseScanParams, scanTotal } from "../src/data/woningscan.ts";
import { isComplete, privateSignals, QUESTION_MAP, questionOptions } from "../supabase/functions/_shared/quickscan/engine.ts";
import { assertAllowedRecipient, reportMailEnvelope, resolveRecipients, TEST_ALLOWLIST } from "../supabase/functions/_shared/quickscan/mail-policy.ts";
import { OPERATIONAL_COPY_EMAIL } from "../supabase/functions/_shared/mail.ts";
import { persistQuickscan, reportNumberFor, SAVE_ERROR, UNCERTAIN_ERROR } from "../supabase/functions/_shared/quickscan/persist.ts";
import { reportEmail } from "../supabase/functions/_shared/quickscan/delivery.ts";

test("contactformulier weigert ontvanger, prijs en ingevulde honeypot", () => {
  const contact = {
    id: "e47b6ce2-7050-4651-bb5b-65319ffb1c30",
    type: "contact", name: "Test", email: "test@example.com",
    message: "Vraag", website: "", startedAt: 1795510000000,
  };
  assert.equal(validateContact(contact).success, true);
  assert.equal(validateContact({ ...contact, to: "other@example.com" }).success, false);
  assert.equal(validateContact({ ...contact, price: 1 }).success, false);
  assert.equal(validateContact({ ...contact, website: "bot" }).success, false);
});

test("contactaanvragen normaliseren tekst en vereisen velden per type", () => {
  const contact = {
    id: "e47b6ce2-7050-4651-bb5b-65319ffb1c30", type: "contact",
    name: " Test ", email: " test@example.com ", message: " Vraag ", website: "", startedAt: 1,
  };
  const result = validateContact(contact);
  assert.equal(result.success, true);
  assert.equal(result.data.name, "Test");
  assert.equal(result.data.email, "test@example.com");
  assert.equal(result.data.message, "Vraag");
  for (const change of [
    { name: " " }, { email: "ongeldig" }, { id: "not-a-uuid" }, { startedAt: 0 },
    { message: " " }, { message: "x".repeat(4001) },
    { type: "woningscan", packageId: "quickscan", address: "Diest" },
    { type: "woningscan", packageId: "woningscan" },
    { type: "renovation", renovationType: "Andere", location: " " },
    { reportRef: "test@example.com" }, { drone: "true" },
  ]) assert.equal(validateContact({ ...contact, ...change }).success, false);
  assert.equal(validateContact({ ...contact, type: "woningscan", packageId: "woningscan", address: "Diest" }).success, true);
  assert.equal(validateContact({ ...contact, type: "renovation", renovationType: "Andere", location: "Diest" }).success, true);
  assert.equal(validateContact(null).success, false);
});

test("Quickscan valideert persoonsgegevens, antwoorden en honeypot op de server", () => {
  const request = {
    firstName: " Test ", lastName: " Voorbeeld ", email: " test@example.com ",
    municipality: " Diest ", phone: " +32 12/34 ", marketingConsent: false,
    answers: { Q02: "open", H01: ["gas", "elektrisch"] }, website: "", startedAt: 1,
    ignored: "unknown",
  };
  const result = validateQuickscan(request);
  assert.equal(result.success, true);
  assert.equal(result.data.firstName, "Test");
  assert.equal(result.data.phone, "+32 12/34");
  assert.equal("ignored" in result.data, false);
  for (const change of [
    { firstName: " " }, { email: "ongeldig" }, { municipality: "x" }, { phone: "abc" },
    { marketingConsent: "false" }, { startedAt: 1.5 }, { website: "bot" },
    { answers: null }, { answers: { Q02: 42 } }, { answers: { Q02: "x".repeat(41) } },
    { answers: { H01: Array(13).fill("gas") } }, { answers: { H01: ["gas", null] } },
  ]) assert.equal(validateQuickscan({ ...request, ...change }).success, false);
  assert.equal(validateQuickscan(null).success, false);
  assert.deepEqual(validateQuickscan({ ...request, email: "ongeldig" }).fields, { email: ["Ongeldige waarde."] });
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
  assert.deepEqual(resolveRecipients("lead_notification", "customer@example.com", "test"), [...TEST_ALLOWLIST]);
  assert.throws(() => assertAllowedRecipient("customer@example.com", "test"));
  assert.doesNotThrow(() => assertAllowedRecipient(TEST_ALLOWLIST[0], "test"));
});

test("productierapport verstuurt de operationele kopie uitsluitend via bcc", () => {
  assert.deepEqual(reportMailEnvelope(" CUSTOMER@example.com ", "production"), {
    to: ["customer@example.com"],
    bcc: [OPERATIONAL_COPY_EMAIL],
  });
  assert.deepEqual(reportMailEnvelope(OPERATIONAL_COPY_EMAIL, "production"), { to: [OPERATIONAL_COPY_EMAIL] });
  assert.deepEqual(resolveRecipients("report", null, "production"), []);
});

test("Quickscan-rapportmail gebruikt het publieke DIMAC-SVG-logo", () => {
  const mail = reportEmail("Test", "QS-20261029-ABCDEF12");
  assert.match(mail.html, /<img src="https:\/\/www\.dimac\.be\/assets\/dimac-logo-circle\.svg" alt="DIMAC"/);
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

test("Quickscan-registratie bewaart de snapshot en gebruikt die van een duplicaat", async () => {
  const savedSnapshot = { version: 1, saved: true };
  const input = {
    reportNumber: "QS-20261029-ABCDEF12",
    lead: { marker: "lead" },
    responses: [{ marker: "response" }],
    report: { report_snapshot: "old", marker: "report" },
    snapshot: { version: 1 },
    events: [{ marker: "event" }],
  };
  let registered;
  const db = {
    register: async (args) => {
      registered = args;
      return { data: { duplicate: true, snapshot: savedSnapshot }, error: null };
    },
    findReport: async () => { throw new Error("Onverwachte opzoeking"); },
  };
  assert.deepEqual(await persistQuickscan(db, input), { ok: true, duplicate: true, snapshot: savedSnapshot });
  assert.deepEqual(registered, {
    p_report_number: input.reportNumber,
    p_lead: input.lead,
    p_responses: input.responses,
    p_report: { marker: "report", report_snapshot: input.snapshot },
    p_events: input.events,
  });
});

test("een bevestigde databasefout meldt geen geslaagde Quickscan-opslag", async () => {
  const input = { reportNumber: "QS-20261029-ABCDEF12", lead: {}, responses: [], report: {}, snapshot: {}, events: [] };
  const db = {
    register: async () => ({ data: null, error: { code: "test-error" } }),
    findReport: async () => { throw new Error("Onverwachte opzoeking"); },
  };
  assert.deepEqual(await persistQuickscan(db, input), { ok: false, status: 500, error: SAVE_ERROR, uncertain: false });
});
