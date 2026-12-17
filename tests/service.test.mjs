import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import {
  opGetSurgeBoard, opGetProject, opCheckSuspicious,
  opCompareProjects, opProjectAfter30d, opGetScoring,
} from "../dist/service.js";

const fx = (n) => fileURLToPath(new URL(`./fixtures/${n}`, import.meta.url));
const src = { feedUrl: fx("feed.json"), historyUrl: fx("history.json") };
const srcNoHistory = { feedUrl: fx("feed.json"), historyUrl: fx("missing.json") };

test("board: velocity with date and basis", async () => {
  const r = await opGetSurgeBoard(src, "velocity", 15);
  assert.equal(r.data.dataDate, "2026-12-17");
  assert.equal(r.data.items[0].name, "acme/orca");
  assert.equal(r.data.items[0].gain7d, 7000);
  assert.match(r.data.basis, /口径/);
});

test("board: new + limit", async () => {
  const r = await opGetSurgeBoard(src, "new", 1);
  assert.equal(r.data.items.length, 1);
  assert.equal(r.data.items[0].suspicious, true);
});

test("project: found uses history series", async () => {
  const r = await opGetProject(src, "acme/orca");
  assert.equal(r.data.found, true);
  assert.equal(r.data.trendSource, "history-export");
  assert.equal(r.data.trendDays, 47);
});

test("project: history 404 degrades to feed trend", async () => {
  const r = await opGetProject(srcNoHistory, "acme/orca");
  assert.equal(r.data.found, true);
  assert.equal(r.data.trendSource, "feed-trend");
  assert.equal(r.data.trendDays, 16);
});

test("project: untracked reported honestly", async () => {
  const r = await opGetProject(src, "nobody/nothing");
  assert.equal(r.data.found, false);
});

test("suspicious: flagged with basis, not verdict", async () => {
  const r = await opCheckSuspicious(src, "new/fake");
  assert.equal(r.data.flagged, true);
  assert.equal(r.data.checks.forkRatePct, 0.3);
  assert.match(r.data.note, /不等于断言/);
  const ok = await opCheckSuspicious(src, "new/real");
  assert.equal(ok.data.flagged, false);
});

test("compare: mixed found/not found", async () => {
  const r = await opCompareProjects(src, ["acme/orca", "new/real", "nobody/nothing"]);
  assert.deepEqual(r.data.rows.map((x) => x.found), [true, true, false]);
});

test("after30d: enough data computes gains", async () => {
  const r = await opProjectAfter30d(src, "acme/orca");
  assert.equal(r.data.enoughData, true);
  assert.equal(r.data.gainFirst30d, 30 * 850);
});

test("after30d: short series says so, no extrapolation", async () => {
  const r = await opProjectAfter30d(src, "new/real");
  assert.equal(r.data.enoughData, false);
  assert.equal(r.data.spanDays, 7);
});

test("scoring: tier filter and ordering", async () => {
  const all = await opGetScoring(src);
  assert.equal(all.data.items[0].name, "acme/skills");
  const deep = await opGetScoring(src, "深耕");
  assert.equal(deep.data.items.length, 2);
  assert.ok(deep.data.items.every((x) => x.tier === "深耕"));
});
