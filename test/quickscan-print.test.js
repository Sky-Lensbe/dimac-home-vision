import { test } from "node:test";
import assert from "node:assert/strict";
import { openReportPdf } from "../src/lib/openReportPdf.ts";

function setup(mode = "viewer") {
  const calls = [];
  let check;
  const viewer = { closed: mode === "closed", opener: {}, document: { body: {}, title: "" }, location: { replace(url) { if (mode === "navigation-failed") throw new Error("navigation failed"); calls.push(["navigate", url]); } }, close() { this.closed = true; calls.push(["close"]); } };
  const ports = {
    hasViewer: !["no-viewer", "unknown-viewer"].includes(mode),
    reserve: () => { calls.push(["open"]); return mode === "blocked" ? null : viewer; },
    download: (blob, filename) => calls.push(["download", blob, filename]),
    createUrl: blob => { calls.push(["url", blob]); return "blob:retained"; },
    revokeUrl: url => calls.push(["revoke", url]),
    watchClosed: (tab, cleanup) => { check = () => { if (tab.closed) cleanup(); }; },
  };
  return { calls, viewer, ports, check: () => check() };
}

test("PDF opening reserves once before generation and retains its URL until the viewer closes", async () => {
  const s = setup();
  let release;
  const blob = new Blob(["snapshot-pdf"], { type: "application/pdf" });
  const task = openReportPdf(() => { s.calls.push(["build"]); return new Promise(resolve => { release = resolve; }); }, "report.pdf", s.ports);
  assert.deepEqual(s.calls, [["open"], ["build"]]);
  assert.equal(s.viewer.opener, null);
  release(blob);
  assert.equal(await task, "opened");
  s.check();
  assert.equal(s.calls.filter(c => c[0] === "navigate").length, 1);
  assert.equal(s.calls.filter(c => c[0] === "revoke").length, 0);
  s.viewer.closed = true;
  s.check();
  assert.deepEqual(s.calls.at(-1), ["revoke", "blob:retained"]);
});

for (const mode of ["blocked", "no-viewer", "unknown-viewer", "closed", "navigation-failed"]) {
  test(`one PDF generation and one download fallback: ${mode}`, async () => {
    const s = setup(mode);
    let builds = 0;
    const blob = new Blob(["historical-pdf"]);
    assert.equal(await openReportPdf(async () => { builds++; return blob; }, "historical.pdf", s.ports), "downloaded");
    assert.equal(builds, 1);
    assert.deepEqual(s.calls.filter(c => c[0] === "download"), [["download", blob, "historical.pdf"]]);
    assert.equal(s.calls.filter(c => c[0] === "open").length, s.ports.hasViewer ? 1 : 0);
  });
}

test("generation failure closes the reserved tab without navigating or downloading", async () => {
  const s = setup();
  await assert.rejects(openReportPdf(async () => { throw new Error("PDF failed"); }, "report.pdf", s.ports), /PDF failed/);
  assert.deepEqual(s.calls, [["open"], ["close"]]);
});