import { test } from "node:test";
import assert from "node:assert/strict";
import { adminChartData } from "../src/frontend/admin-charts.ts";

test("dashboardgrafieken tellen dezelfde leads en onderscheiden ontbrekende rapporten", () => {
  const leads = [
    { status: "nieuw", marketing_consent: true, quickscan_reports: [{ drone_recommendation: true }] },
    { status: "afgehandeld", marketing_consent: false, quickscan_reports: [{ drone_recommendation: false }] },
    { status: "nieuw", marketing_consent: true, quickscan_reports: [] },
    { status: "historische_status", marketing_consent: false },
  ];
  const data = adminChartData(leads);
  assert.equal(data.total, 4);
  assert.equal(data.statuses.find((item) => item.label === "Nieuw").count, 2);
  assert.equal(data.statuses.find((item) => item.label === "Afgehandeld").count, 1);
  assert.deepEqual(data.statuses.at(-1), { label: "Andere status", count: 1 });
  assert.deepEqual(data.drone.map((item) => item.count), [1, 1, 2]);
  assert.deepEqual(data.marketing.map((item) => item.count), [2, 2]);
  for (const values of [data.statuses, data.drone, data.marketing]) {
    assert.equal(values.reduce((sum, item) => sum + item.count, 0), data.total);
  }
});

test("dashboardgrafieken gebruiken het eerste rapport net als de bestaande tellers", () => {
  const data = adminChartData([
    { status: "nieuw", marketing_consent: false, quickscan_reports: [
      { drone_recommendation: false }, { drone_recommendation: true },
    ] },
  ]);
  assert.deepEqual(data.drone.map((item) => item.count), [0, 1, 0]);
  assert.deepEqual(data.marketing.map((item) => item.count), [0, 1]);
});

test("een leeg dashboard heeft geen fictieve aantallen", () => {
  const data = adminChartData([]);
  assert.equal(data.total, 0);
  for (const values of [data.statuses, data.drone, data.marketing]) {
    assert.ok(values.every((item) => item.count === 0));
  }
});
