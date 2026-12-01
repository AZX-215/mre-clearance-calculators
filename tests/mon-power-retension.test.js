const test = require("node:test");
const assert = require("node:assert/strict");
const core = require("../mon-power-retension-core.js");

test("whole-inch measurements validate and blank values remain missing", () => {
  assert.equal(core.inches("", ""), null);
  assert.equal(core.inches("0", "0"), 0);
  assert.equal(core.inches("2", "3"), 27);
  assert.equal(core.inches("2", "12"), null);
  assert.equal(core.inches("-1", "2"), null);
  assert.equal(core.inches("1.5", "2"), null);
});
test("compares provided measurements without deriving a proposed value", () => {
  assert.deepEqual(core.compare(20, 25, 23), {existingMargin: -3, proposedMargin: 2, change: 5});
  assert.equal(core.compare(20, null, 23), null);
  assert.equal(core.compare(20, -1, 23), null);
  assert.equal(core.format(-13), "−1′ 1″");
  assert.equal(core.format(0), "0′ 0″");
});
test("excluded power categories block assessment", () => {
  assert.equal(core.warning("power", "primary").blocked, true);
  assert.equal(core.warning("power", "open-secondary").blocked, true);
  assert.equal(core.warning("communications", "catv").blocked, false);
  assert.equal(core.warning("power", "multiplex"), null);
});
test("wire selection and unsupported types disable all measurements", () => {
  const excluded = core.inputState("power", "primary");
  assert.equal(excluded.measurementsEnabled, false);
  assert.equal(excluded.notice.text, "FirstEnergy excludes this conductor type from re-sagging.");
  assert.equal(core.inputState("power", "open-secondary").measurementsEnabled, false);
  assert.equal(core.inputState("power", "multiplex").measurementsEnabled, false);
  assert.equal(core.inputState("power", "other").measurementsEnabled, false);
  assert.equal(core.inputState("power", "1-0-triplex").measurementsEnabled, true);
  assert.equal(core.inputState("communications", "other").measurementsEnabled, false);
  assert.equal(core.inputState("communications", "fiber").measurementsEnabled, true);
});
test("individual wire selection migrates existing saved values and supplies a reference", () => {
  assert.equal(core.migrateType("power", {type:"multiplex",wire:"1-0-triplex"}), "1-0-triplex");
  assert.equal(core.migrateType("power", {type:"other"}), "");
  assert.equal(core.migrateType("communications", {type:"other"}), "");
  assert.equal(core.migrateType("power", {type:"primary"}), "primary");
  assert.match(core.reference("power", "1-0-triplex").wire, /1\/0 Triplex/);
  assert.equal(core.reference("communications", "catv").wire, "CATV");
  assert.equal(core.reference("power", "other"), null);
});
test("individual primary types are excluded while matching neutral types support clearance assessment", () => {
  for (const type of ["primary-4-acsr","primary-2-aaac","primary-1-0-acsr","primary-336-4-aac","primary-477-acsr","primary-636-aac","primary-795-aac"]) {
    assert.equal(core.inputState("power", type).measurementsEnabled, false);
    assert.match(core.reference("power", type).source, /Primary Sag Tables/);
    const neutral = type.replace(/^primary-/, "neutral-");
    assert.equal(core.inputState("power", neutral).measurementsEnabled, true);
    assert.match(core.reference("power", neutral).wire, /Neutral/);
    assert.equal(core.reference("power", neutral).standard, core.reference("power", type).standard);
    assert.equal(core.migrateType("power", {type:neutral}), neutral);
  }
  assert.equal(core.inputState("power", "neutral").measurementsEnabled, false);
  assert.equal(core.migrateType("power", {type:"neutral"}), "");
});
test("selected construction reference identifies the applicable standard number", () => {
  assert.equal(core.reference("power", "neutral-2-aaac").standard, "CS 04-601");
  assert.equal(core.reference("power", "primary-2-aaac").standard, "CS 04-601");
  assert.equal(core.reference("power", "1-0-triplex").standard, "CS 04-626");
});
test("additional multiplex neutral members are individually selectable with assembly provenance", () => {
  const types = ["neutral-6-acsr", "neutral-4-aaac", "neutral-2-0-acsr", "neutral-4-0-acsr"];
  for (const type of types) {
    assert.equal(core.inputState("power", type).measurementsEnabled, true);
    assert.match(core.reference("power", type).source, /multiplex assembly reference/);
    assert.match(core.reference("power", type).note, /not a standalone/);
    assert.equal(core.migrateType("power", {type}), type);
  }
});
