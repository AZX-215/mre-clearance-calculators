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
  assert.equal(core.warning("power", "other").blocked, true);
  assert.equal(core.warning("communications", "catv").blocked, false);
  assert.equal(core.warning("power", "multiplex"), null);
});
test("wire selection and unsupported types disable all measurements", () => {
  const excluded = core.inputState("power", "primary", "1-0-triplex");
  assert.equal(excluded.measurementsEnabled, false);
  assert.equal(excluded.wireEnabled, false);
  assert.equal(excluded.notice.text, "FirstEnergy excludes this conductor type from re-sagging.");
  assert.equal(core.inputState("power", "open-secondary", "").measurementsEnabled, false);
  assert.equal(core.inputState("power", "multiplex", "").measurementsEnabled, false);
  assert.equal(core.inputState("power", "multiplex", "other").measurementsEnabled, false);
  assert.equal(core.inputState("power", "multiplex", "1-0-triplex").measurementsEnabled, true);
  assert.equal(core.inputState("communications", "other", "").measurementsEnabled, false);
  assert.equal(core.inputState("communications", "fiber", "").measurementsEnabled, true);
});
