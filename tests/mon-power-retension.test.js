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
test("power uses printed 32°F values, identifies the source section, and flags ambiguous cells", () => {
  const aaac = core.powerSag("neutral-2-aaac", 300);
  assert.equal(aaac.sag, 87);
  assert.equal(aaac.status, "shaded");
  assert.match(aaac.basis, /04-601.*310 ft.*32°F/);
  assert.equal(core.powerSag("neutral-2-aaac", 150).sag, 26);
  assert.equal(core.powerSag("neutral-2-aaac", 150).status, "ok");
  assert.equal(core.powerSag("neutral-2-aaac", 150, "220").status, "wrong-ruling");
  assert.equal(core.powerSag("4-triplex", 180).status, "choose-ruling");
  assert.equal(core.powerSag("4-triplex", 180, "150").sag, 80);
  assert.equal(core.powerSag("4-triplex", 180, "220").sag, 72);
  assert.equal(core.powerSag("4-triplex", 240).status, "ambiguous-cell");
  assert.equal(core.powerSag("6-duplex", 249).status, "ambiguous-cell");
  assert.match(core.powerSag("1-0-triplex", 150).basis, /04-626/);
  assert.match(core.powerSag("1-0-quadruplex", 150).basis, /04-636/);
  assert.deepEqual(core.powerSag("primary-2-aaac", 150), core.powerSag("neutral-2-aaac", 150));
  assert.equal(core.powerSag("open-secondary", 150).status, "excluded");
});
test("Power rounds to the nearest printed row, uses the longer row on ties, and respects the chart range", () => {
  const triplex = "1-0-triplex";
  const cases = [[104.9, 100], [105, 110], [106, 110], [110, 110], [174.49, 170], [179, 179], [179.5, 180], [249.5, 250]];
  for (const [span, row] of cases) {
    const rounded = core.powerSag(triplex, span);
    assert.equal(rounded.sag, core.powerSag(triplex, row).sag);
    assert.ok(rounded.basis.endsWith(row + " ft chart row"));
  }
  assert.equal(core.powerSag(triplex, 106).sag, 17);
  assert.match(core.powerSag(triplex, 106).basis, /150 ft ruling span.*106 ft entered → 110 ft chart row/);
  assert.match(core.powerSag(triplex, 179.5).basis, /220 ft ruling span/);
  assert.equal(core.powerSag(triplex, 106, "150").sag, 17);
  assert.match(core.powerSag(triplex, 106, "220").message, /110 ft.*150 ft ruling-span section/);
  assert.match(core.powerSag("4-triplex", 180.5).message, /180 ft chart row appears in two sections/);
  assert.equal(core.powerSag("4-triplex", 180.5, "220").sag, 72);
  assert.equal(core.powerSag("4-triplex", 239.8).status, "ambiguous-cell");
  assert.equal(core.powerSag(triplex, 350.1).status, "off-table");
});
test("positive short power spans use the 100 ft row for every charted wire", () => {
  for (const {type, charts} of Object.values(core.powerGroups).flat()) {
    if (!charts?.length) continue;
    const reference = core.powerSag(type, 100);
    assert.ok(Number.isFinite(reference.sag), type);
    for (const span of [0.5, 75, 99.9]) {
      const short = core.powerSag(type, span);
      assert.equal(short.sag, reference.sag, type + " at " + span + " ft");
      assert.equal(short.status, reference.status, type);
      assert.ok(short.basis.endsWith(span + " ft entered → 100 ft chart row"), type);
    }
  }
  for (const span of [0, -1, NaN, Infinity]) {
    assert.equal(core.powerSag("1-0-triplex", span).status, "off-table");
  }
  assert.equal(core.powerSag("1-0-triplex", 75, "220").status, "wrong-ruling");
  assert.equal(core.powerSag("neutral-6-cu", 75).status, "no-chart");
  assert.equal(core.powerSag("open-secondary", 75).status, "excluded");
});
test("primary measurements are reference only and open-wire secondary blocks assessment", () => {
  const text = "FirstEnergy excludes this conductor category from re-sagging";
  assert.deepEqual(core.inputState("power", "primary-2-aaac"), {
    measurementsEnabled: true, notice: { blocked: false, exclusion: true, text }
  });
  assert.deepEqual(core.inputState("power", "open-secondary"), {
    measurementsEnabled: false, notice: { blocked: true, exclusion: true, text }
  });
  assert.equal(core.warning("communications", "telecom-0.500").blocked, false);
  assert.equal(core.warning("power", "multiplex"), null);
});
test("wire selection and unsupported types disable all measurements", () => {
  assert.deepEqual(core.inputState("power", "primary"), { measurementsEnabled: false, notice: null });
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
  assert.equal(core.migrateType("power", {type:"primary"}), "");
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
    "Primary (reference only)": {
      "primary-4-acsr": [600], "primary-2-aaac": [601], "primary-1-0-acsr": [602],
      "primary-336-4-aac": [604], "primary-477-acsr": [605],
      "primary-636-aac": [606], "primary-795-aac": [609]
    },
    "Neutral": {
      "neutral-4-copperweld": [], "neutral-6-copperweld": [],
      "neutral-6-cu": [], "neutral-2-cu": [], "neutral-1-cu": [], "neutral-1-0-cu": [],
      "neutral-4-acsr": [600], "neutral-2-acsr": [], "neutral-1-0-acsr": [602],
      "neutral-3-0-acsr": [], "neutral-336-4-acsr": [], "neutral-477-acsr": [],
      "neutral-2-aaac": [601], "neutral-3-0-aaac": [],
      "neutral-336-4-aac": [], "neutral-397-5-aac": [], "neutral-556-5-aac": [],
      "neutral-636-aac": [], "neutral-795-aac": []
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
  const assembly = core.reference("power", "1-0-quadruplex");
  assert.match(assembly.source, /multiplex assembly/);
  assert.match(assembly.note, /complete assembly/);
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
test("unmatched neutral specs only calculate measured sag and legacy assembly choices migrate to secondary", () => {
  for (const type of ["neutral-6-copperweld", "neutral-6-cu", "neutral-3-0-acsr", "neutral-3-0-aaac", "neutral-336-4-aac"]) {
    assert.equal(core.inputState("power", type).measurementsEnabled, true);
    assert.equal(core.reference("power", type).charts.length, 0);
    assert.equal(core.powerSag(type, 150).status, "no-chart");
    assert.deepEqual(core.midpoint(360, 360, 324, core.powerSag(type, 150).sag), { average: 360, existingSag: 36 });
  }
  const former = {
    "neutral-6-acsr": "6-duplex", "neutral-4-aaac": "4-triplex",
    "neutral-2-0-acsr": "4-0-triplex", "neutral-4-0-acsr": "4-0-quadruplex"
  };
  for (const [type, secondary] of Object.entries(former)) {
    assert.equal(core.reference("power", type), null);
    assert.equal(core.migrateType("power", { type }), secondary);
  }
  const type = "neutral-1-0-acsr-assembly";
  assert.equal(core.migrateType("power", { type, "chart-id": "04-626" }), "1-0-triplex");
  assert.equal(core.migrateType("power", { type, "chart-id": "04-636" }), "1-0-quadruplex");
  assert.equal(core.migrateType("power", { type }), "");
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
test("built-in model baselines cover all communication wires and interpolate only within range", () => {
  for (const { type } of Object.values(core.commGroups).flat()) {
    for (const mode of ["full", "slack"]) {
      const result = core.commSag(type, mode, 150, 0);
      assert.equal(result.status, "ok", type + " " + mode);
      assert.ok(result.sag > 0);
    }
  }
  // The model lists 125 and 188 lbf at 100 and 125 ft for this wire and case.
  const weight = 0.259;
  const a = (125 + (188 - 125) * 10 / 25) / weight;
  const result = core.commSag("fiber-0.500", "full", 110, 0);
  assert.ok(Math.abs(result.sag - 12 * a * (Math.cosh(110 / (2 * a)) - 1)) < 1e-9);
  assert.match(result.basis, /100–125 ft model rows \(interpolated\).*DJSA-72/);
  assert.equal(core.format(core.commSag("fiber-0.500", "full", 100, 0).sag), "2′ 7.1″");
  assert.equal(core.format(core.commSag("fiber-0.500", "slack", 100, 0).sag), "8′ 7.2″");
  const unequal = core.commSag("fiber-0.500", "full", 110, 36);
  const sagRatio = Math.hypot(1, 3 / (2 * a * Math.sinh(110 / (2 * a))));
  assert.ok(Math.abs(unequal.sag - result.sag * sagRatio) < 1e-9);
  assert.equal(core.commSag("fiber-0.500", "full", 50_000, 0).status, "off-model");
  assert.equal(core.commSag("fiber-0.500", "full", 10, 0).status, "off-model");
  assert.equal(core.commSag("other", "full", 100, 0).status, "no-baseline");
});
test("both calculators require span length and measured midpoint instead of proposed clearance", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "mon-power-retension.html"), "utf8");
  assert.equal((html.match(/name="span-length"[^>]*required/g) || []).length, 2);
  assert.equal((html.match(/data-measure="midpoint"/g) || []).length, 2);
  assert.equal((html.match(/>Span length<\/label>/g) || []).length, 2);
  assert.doesNotMatch(html, /type="file"/);
  assert.doesNotMatch(html, /data-measure="proposed"/);
  assert.doesNotMatch(html, /<option value="catv"/);
});
