const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const core = require("../mon-power-retension-core.js");

test("whole-inch measurements validate and blank values remain missing", () => {
  assert.equal(core.inches("", ""), null);
  assert.equal(core.inches("0", "0"), 0);
  assert.equal(core.inches("2", "3"), 27);
  assert.equal(core.inches("2", "12"), null);
  assert.equal(core.inches("-1", "2"), null);
  assert.equal(core.inches("1.5", "2"), null);
});
test("uses the attachment chord midpoint and retains a half-inch through the calculation", () => {
  assert.deepEqual(core.midpoint(360, 361, 264, 87), {
    average: 360.5, existingSag: 96.5, referenceSag: 87, finalHeight: 273.5, excess: 9.5
  });
  assert.deepEqual(core.midpoint(360, 360, 360), { average: 360, existingSag: 0 });
  assert.equal(core.midpoint(360, 360, 361, 87), null);
  assert.equal(core.midpoint(360, null, 264, 87), null);
  assert.equal(core.format(-13), "−1′ 1″");
  assert.equal(core.format(0), "0′ 0″");
  assert.equal(core.format(273.5), "22′ 9.5″");
  assert.equal(core.format(23.99), "2′ 0″");
});
test("power uses exact 32°F rows, identifies the source section, and flags source gaps", () => {
  const aaac = core.powerSag("neutral-2-aaac", 300);
  assert.equal(aaac.sag, 87);
  assert.equal(aaac.status, "shaded");
  assert.match(aaac.basis, /04-601.*310 ft.*32°F/);
  assert.equal(core.powerSag("neutral-2-aaac", 150).sag, 26);
  assert.equal(core.powerSag("neutral-2-aaac", 150).status, "ok");
  assert.equal(core.powerSag("neutral-2-aaac", 151).status, "off-table");
  assert.equal(core.powerSag("neutral-2-aaac", 150, "", "220").status, "off-table");
  assert.equal(core.powerSag("4-triplex", 180).status, "choose-ruling");
  assert.equal(core.powerSag("4-triplex", 180, "", "150").sag, 80);
  assert.equal(core.powerSag("4-triplex", 180, "", "220").sag, 72);
  assert.equal(core.powerSag("4-triplex", 240).status, "ambiguous-cell");
  assert.equal(core.powerSag("6-duplex", 249).status, "ambiguous-cell");
  assert.equal(core.powerSag("neutral-1-0-acsr-assembly", 150).status, "choose-chart");
  assert.match(core.powerSag("neutral-1-0-acsr-assembly", 150, "04-636").basis, /04-636/);
  assert.equal(core.powerSag("primary-2-aaac", 150).status, "excluded");
  assert.equal(core.powerSag("open-secondary", 150).status, "excluded");
});
test("excluded power categories block assessment", () => {
  assert.equal(core.warning("power", "primary").blocked, true);
  assert.equal(core.warning("power", "open-secondary").blocked, true);
  assert.equal(core.warning("communications", "telecom-0.500").blocked, false);
  assert.equal(core.warning("power", "multiplex"), null);
});
test("wire selection and unsupported types disable all measurements", () => {
  const excluded = core.inputState("power", "primary");
  assert.equal(excluded.measurementsEnabled, false);
  assert.match(excluded.notice.text, /West Virginia MRE procedure excludes/);
  assert.equal(core.inputState("power", "open-secondary").measurementsEnabled, false);
  assert.equal(core.inputState("power", "multiplex").measurementsEnabled, false);
  assert.equal(core.inputState("power", "other").measurementsEnabled, false);
  assert.equal(core.inputState("power", "1-0-triplex").measurementsEnabled, true);
  assert.equal(core.inputState("communications", "other").measurementsEnabled, false);
  assert.equal(core.inputState("communications", "fiber-0.500").measurementsEnabled, true);
});
test("individual wire selection migrates existing saved values and supplies a reference", () => {
  assert.equal(core.migrateType("power", {type:"multiplex",wire:"1-0-triplex"}), "1-0-triplex");
  assert.equal(core.migrateType("power", {type:"multiplex",wire:"neutral-2-aaac"}), "");
  assert.equal(core.migrateType("power", {type:"other"}), "");
  assert.equal(core.migrateType("communications", {type:"other"}), "");
  assert.equal(core.migrateType("power", {type:"primary"}), "primary");
  assert.match(core.reference("power", "1-0-triplex").wire, /1\/0 Triplex/);
  assert.equal(core.reference("communications", "catv"), null);
  assert.equal(core.reference("communications", "fiber-0.500").wire, "FIBER - 0.500 (7/0)");
  assert.equal(core.reference("power", "other"), null);
});
test("every selector entry maps to the audited chart IDs and preserves exclusions", () => {
  const expected = {
    "Multiplex secondary": {
      "6-duplex": [622], "4-triplex": [624], "1-0-triplex": [626],
      "4-0-triplex": [628], "1-0-quadruplex": [636], "4-0-quadruplex": [638]
    },
    "Primary (excluded)": {
      "primary-4-acsr": [600], "primary-2-aaac": [601], "primary-1-0-acsr": [602],
      "primary-336-4-aac": [604], "primary-477-acsr": [605],
      "primary-636-aac": [606], "primary-795-aac": [609], primary: []
    },
    "Neutral — standalone bare": {
      "neutral-4-acsr": [600], "neutral-2-aaac": [601], "neutral-1-0-acsr": [602]
    },
    "Neutral — multiplex members": {
      "neutral-6-acsr": [622], "neutral-4-aaac": [624], "neutral-1-0-acsr-assembly": [626, 636],
      "neutral-2-0-acsr": [628], "neutral-4-0-acsr": [638]
    },
    "Open-wire secondary (excluded)": { "open-secondary": [] }
  };
  assert.deepEqual(Object.keys(core.powerGroups), Object.keys(expected));
  for (const [label, wires] of Object.entries(core.powerGroups)) {
    const enabled = !label.endsWith("(excluded)");
    assert.deepEqual(Object.keys(expected[label]), wires.map(wire => wire.type));
    for (const {type} of wires) {
      const reference = core.reference("power", type);
      assert.deepEqual((reference.charts || []).map(chart => chart.id), expected[label][type].map(id => "04-" + id), type);
      assert.equal(core.inputState("power", type).measurementsEnabled, enabled, type);
      assert.equal(core.migrateType("power", {type}), type);
    }
  }
});
test("standalone and assembly neutral references stay distinct and include the source sheets", () => {
  const bare = core.reference("power", "neutral-2-aaac");
  assert.match(bare.source, /standalone bare-conductor/);
  assert.equal(bare.charts[0].title, "#2 (7 Str.) AAAC Bare Sag Tables");
  const member = core.reference("power", "neutral-1-0-acsr-assembly");
  assert.match(member.source, /multiplex assembly/);
  assert.match(member.note, /complete multiplex assembly/);
  const charts = new Set(Object.values(core.powerGroups).flat().flatMap(wire => wire.charts || []));
  assert.equal(charts.size, 13);
  for (const chart of charts) {
    assert.match(chart.title, /Sag Tables$/);
    const file = path.join(__dirname, "..", "references", "firstenergy", "cs-" + chart.id);
    assert.equal(fs.readFileSync(file + ".pdf", "ascii").slice(0, 5), "%PDF-");
    const png = fs.readFileSync(file + ".png");
    assert.equal(png.toString("ascii", 1, 4), "PNG");
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1530, 1980]);
  }
});
test("saved unsupported neutral selections reset without selecting a different construction", () => {
  for (const type of ["neutral", "neutral-336-4-aac", "neutral-477-acsr", "neutral-636-aac", "neutral-795-aac"]) {
    assert.equal(core.reference("power", type), null);
    assert.equal(core.inputState("power", type).measurementsEnabled, false);
    assert.equal(core.migrateType("power", {type}), "");
  }
});

test("communication model classifications are individual, complete and unique", () => {
  assert.deepEqual(Object.keys(core.commGroups), ["Fiber optic","ADSS","Telecom (copper)"]);
  assert.deepEqual(Object.values(core.commGroups).map(wires => wires.length), [4,7,12]);
  const types = Object.values(core.commGroups).flat();
  assert.equal(new Set(types.map(item => item.type)).size, 23);
  for (const {type, wire} of types) {
    assert.equal(core.inputState("communications", type).measurementsEnabled, true);
    assert.equal(core.reference("communications", type).wire, wire);
    assert.equal(core.migrateType("communications", {type}), type);
  }
  for (const type of ["fiber","telco","catv"]) assert.equal(core.migrateType("communications", {type}), "");
  assert.equal(core.reference("communications", "telecom-3.000").wire, "TELECOM - 3.000 (7/0)");
});
test("communication model uses comparable baselines, interpolates within range, and flags conflicts", () => {
  const properties = { temperature: 60, ice: 0, wind: 0, conductor_constant: 0 };
  const wire = {
    wire_spec: "FIBER - 0.500 (7/0)", weight: 1, diameter: 0.5,
    tension_tables: {
      full: { _baseline: { properties, tensions: { 10: 5, 30: 15 } } },
      slack: { _baseline: { properties, tensions: { 10: 3, 30: 6 } } }
    }
  };
  const wrap = (...records) => ({ models: { pole_loading: { specs: { wire_specs: records } } } });
  const model = core.readCommModel(wrap(wire, structuredClone(wire), { ...wire, tension_tables: {} }));
  const sag = core.commSag(model, "fiber-0.500", "full", 20, 0);
  assert.ok(Math.abs(sag.sag - 120 * (Math.cosh(1) - 1)) < 1e-9);
  assert.match(sag.basis, /10–30 ft model rows \(interpolated\)/);
  const unequal = core.commSag(model, "fiber-0.500", "full", 20, 240 * Math.sinh(1) ** 2);
  assert.ok(Math.abs(unequal.sag - sag.sag * Math.cosh(1)) < 1e-9);
  assert.ok(core.commSag(model, "fiber-0.500", "slack", 20, 0).sag > sag.sag);
  assert.match(core.commSag(model, "fiber-0.500", "full", 10, 0).basis, /10 ft model row$/);
  assert.equal(core.commSag(model, "fiber-0.500", "full", 31, 0).status, "off-model");
  assert.equal(core.commSag(model, "fiber-0.500", "full", 8, 0).status, "off-model");
  assert.equal(core.commSag(model, "adss-0.25", "full", 20, 0).status, "no-baseline");
  const conflict = core.readCommModel(wrap(wire, { ...wire, weight: 2 }));
  assert.equal(core.commSag(conflict, "fiber-0.500", "full", 20, 0).status, "ambiguous-model");
  assert.throws(() => core.readCommModel({}), /Wire Specs/);
  const heavyOnly = { ...wire, tension_tables: { full: { _baseline: { properties: { ...properties, ice: 0.5 } } } } };
  assert.throws(() => core.readCommModel(wrap(heavyOnly)), /60°F baseline/);
});
test("both calculators require span length and measured midpoint instead of proposed clearance", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "mon-power-retension.html"), "utf8");
  assert.equal((html.match(/name="span-length"[^>]*required/g) || []).length, 2);
  assert.equal((html.match(/data-measure="midpoint"/g) || []).length, 2);
  assert.doesNotMatch(html, /data-measure="proposed"/);
  assert.doesNotMatch(html, /<option value="catv"/);
});
