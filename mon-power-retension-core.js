(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./mon-power-sag-data.js"));
  else root.MonPowerAssessment = factory(root.MonPowerSagRows);
})(globalThis, function (sagRows) {
  "use strict";
  function inches(feet, remainder) {
    if (feet === "" && remainder === "") return null;
    const f = feet === "" ? 0 : Number(feet);
    const i = remainder === "" ? 0 : Number(remainder);
    if (!Number.isSafeInteger(f) || f < 0 || !Number.isInteger(i) || i < 0 || i > 11) return null;
    const total = f * 12 + i;
    return Number.isSafeInteger(total) ? total : null;
  }
  function format(value) {
    const tenths = Math.round(Math.abs(value) * 10);
    return (value < 0 && tenths > 0 ? "−" : "") + Math.floor(tenths / 120) + "′ " + tenths % 120 / 10 + "″";
  }
  const commGroups = {
    "Fiber optic": ["0.500","0.625","0.750","1.000"].map(size => ({type: "fiber-" + size, wire: "FIBER - " + size + " (7/0)"})),
    "ADSS": ["0.25","0.375","0.50","0.625","0.75","0.875","1.00"].map(size => ({type: "adss-" + size, wire: 'ADSS - ' + size + '" (1/1)'})),
    "Telecom (copper)": ["0.500","0.625","0.750","1.000","1.250","1.500","1.750","2.000","2.250","2.500","2.750","3.000"].map(size => ({type: "telecom-" + size, wire: "TELECOM - " + size + " (7/0)"}))
  };
  const commTypes = Object.fromEntries(Object.values(commGroups).flat().map(({type, wire}) => [type, wire]));
  const procedure = "West Virginia MRE Procedures Manual";
  const bare = [
    { type: "4-acsr", wire: "#4 ACSR (Swan)", id: "04-600", title: "#4 (6/1) ACSR Bare Sag Tables", bareNeutral: true },
    { type: "2-aaac", wire: "#2 AAAC (Ames)", id: "04-601", title: "#2 (7 Str.) AAAC Bare Sag Tables", bareNeutral: true },
    { type: "1-0-acsr", wire: "1/0 ACSR (Raven)", id: "04-602", title: "1/0 (6/1 Str.) ACSR Bare Sag Tables", bareNeutral: true },
    { type: "336-4-aac", wire: "336.4 kcmil AAC (Tulip)", id: "04-604", title: "336.4 (19 Str.) kcmil AAC Bare Sag Tables" },
    { type: "477-acsr", wire: "477 kcmil ACSR (Pelican)", id: "04-605", title: "477 (18/1 Str) kcmil ACSR Bare Sag Tables" },
    { type: "636-aac", wire: "636 kcmil AAC (Orchid)", id: "04-606", title: "636 (37 Str.) kcmil AAC Bare Sag Tables" },
    { type: "795-aac", wire: "795 kcmil AAC (Arbutus)", id: "04-609", title: "795 (37 Str.) AAC Bare Sag Tables" }
  ];
  const multiplex = [
    { type: "6-duplex", wire: "#6 Duplex with #6 ACSR neutral", id: "04-622", title: "# 6 Duplex with # 6 (6/1) ACSR Neutral Sag Tables" },
    { type: "4-triplex", wire: "#4 Triplex with #4 AAAC neutral", id: "04-624", title: "4 Triplex With 4 AAAC Neutral Sag Tables" },
    { type: "1-0-triplex", wire: "1/0 Triplex with 1/0 ACSR neutral", id: "04-626", title: "1/0 Triplex with 1/0 ACSR Neutral Sag Tables" },
    { type: "4-0-triplex", wire: "4/0 Triplex with 2/0 ACSR neutral", id: "04-628", title: "4/0 Triplex with 2/0 ACSR Neutral Sag Tables" },
    { type: "1-0-quadruplex", wire: "1/0 Quadruplex with 1/0 ACSR neutral", id: "04-636", title: "1/0 Quadruplex with 1/0 ACSR Neutral Sag Tables" },
    { type: "4-0-quadruplex", wire: "4/0 Quadruplex with 4/0 ACSR neutral", id: "04-638", title: "4/0 Quadruplex with 4/0 ACSR Neutral Sag Tables" }
  ];
  const assemblies = Object.fromEntries(multiplex.map(chart => [chart.type, chart]));
  const exclusion = "The West Virginia MRE procedure excludes this conductor category from re-sagging.";
  const assemblySource = "FirstEnergy Construction Standards, multiplex assembly sag tables";
  const bareSource = "FirstEnergy Construction Standards, standalone bare-conductor sag tables";
  const powerGroups = {
    "Multiplex secondary": multiplex.map(chart => ({
      type: chart.type, wire: chart.wire, charts: [chart], source: assemblySource,
      note: "The chart applies to the complete assembly identified in its title."
    })),
    "Primary (excluded)": [
      ...bare.map(chart => ({
        type: "primary-" + chart.type, wire: chart.wire, charts: [chart], source: bareSource,
        note: "Reference only. Primary is excluded from re-sagging.", excluded: true
      })),
      { type: "primary", wire: "Primary (wire unknown)", source: procedure,
        note: "Identify the installed conductor to find its chart.", excluded: true }
    ],
    "Neutral — standalone bare": bare.filter(chart => chart.bareNeutral).map(chart => ({
      type: "neutral-" + chart.type, wire: chart.wire, charts: [chart], source: bareSource,
      note: "The sheet includes a bare-neutral note. Verify the installed wire and applicable notes."
    })),
    "Neutral — multiplex members": [
      ["neutral-6-acsr", "#6 ACSR in #6 duplex", "6-duplex"],
      ["neutral-4-aaac", "#4 AAAC in #4 triplex", "4-triplex"],
      ["neutral-1-0-acsr-assembly", "1/0 ACSR in 1/0 triplex or quadruplex", "1-0-triplex", "1-0-quadruplex"],
      ["neutral-2-0-acsr", "2/0 ACSR in 4/0 triplex", "4-0-triplex"],
      ["neutral-4-0-acsr", "4/0 ACSR in 4/0 quadruplex", "4-0-quadruplex"]
    ].map(([type, wire, ...assemblyTypes]) => ({
      type, wire, charts: assemblyTypes.map(assembly => assemblies[assembly]), source: assemblySource,
      note: "These are complete multiplex assembly references. Use a standalone bare-conductor standard for a separate neutral."
    })),
    "Open-wire secondary (excluded)": [
      { type: "open-secondary", wire: "Open-wire secondary", source: procedure,
        note: "Excluded from re-sagging. CS 04-600 through CS 04-638 contain no dedicated open-wire secondary chart.", excluded: true }
    ]
  };
  const powerTypes = Object.fromEntries(Object.values(powerGroups).flat().map(wire => [wire.type, wire]));

  function warning(mode, type) {
    if (mode === "power" && powerTypes[type]?.excluded) return { blocked: true, text: exclusion };
    if (mode === "communications" && typeof type === "string" && type.startsWith("telecom-") && Object.hasOwn(commTypes, type)) return {
      blocked: false,
      text: "Cable weight and suitability require engineering review."
    };
    return null;
  }
  function inputState(mode, type) {
    const notice = warning(mode, type);
    const known = mode === "power" ? Object.hasOwn(powerTypes, type) : mode === "communications" && Object.hasOwn(commTypes, type);
    return {
      measurementsEnabled: known && !(notice && notice.blocked),
      notice
    };
  }
  function reference(mode, type) {
    if (mode === "power" && Object.hasOwn(powerTypes, type)) return powerTypes[type];
    if (mode === "communications" && Object.hasOwn(commTypes, type)) return {
      wire: commTypes[type],
      source: "Katapult Mon Power Model, Wire Specs",
      note: procedure + " — Communications re-tensioning. Check ground or comm-to-comm clearance and whether cable weight is the cause."
    };
    return null;
  }
  function migrateType(mode, data = {}) {
    if (!data || typeof data !== "object") return "";
    if (mode === "power" && data.type === "multiplex") return Object.hasOwn(assemblies, data.wire) ? data.wire : "";
    return reference(mode, data.type) ? data.type : "";
  }
  function powerSag(type, span, chartId, ruling) {
    const wire = reference("power", type);
    if (!wire || wire.excluded) return { status: "excluded" };
    const chart = wire.charts.length === 1 ? wire.charts[0] : wire.charts.find(sheet => sheet.id === chartId);
    if (!chart) return { status: "choose-chart" };
    const sections = sagRows[chart.id];
    const matches = Object.entries(sections).filter(([section, rows]) => (!ruling || section === ruling) && Object.hasOwn(rows, span));
    if (matches.length > 1) return { status: "choose-ruling" };
    if (!matches.length) return { status: "off-table" };
    const [section, rows] = matches[0];
    const [sag, note] = rows[span];
    const basis = "CS " + chart.id + " · " + section + " ft ruling span · 32°F final sag";
    if (sag === null) return { status: "ambiguous-cell", basis, printed: note };
    return { status: note ? "shaded" : "ok", basis, sag };
  }

  function readCommModel(model) {
    const wires = model?.models?.pole_loading?.specs?.wire_specs;
    if (!wires || typeof wires !== "object") throw new Error("Select a Katapult model export with Wire Specs.");
    const labels = new Set(Object.values(commTypes));
    const result = {};
    for (const wire of Object.values(wires)) {
      if (!wire || !labels.has(wire.wire_spec)) continue;
      // The supplied manual heavy-load records lack the baseline conditions used here.
      for (const mode of ["full", "slack"]) {
        const baseline = wire.tension_tables?.[mode]?._baseline;
        if (!baseline || !(Number.isFinite(wire.weight) && wire.weight > 0)) continue;
        const { temperature, ice, wind, conductor_constant: constant } = baseline.properties || {};
        if (temperature !== 60 || ice !== 0 || wind !== 0 || constant !== 0) continue;
        const rows = Object.entries(baseline.tensions || {}).map(([length, tension]) => [Number(length), tension])
          .sort(([a], [b]) => a - b);
        if (!rows.length || rows.some(([length, tension], i) => !Number.isFinite(length) ||
          length <= 0 || length === rows[i - 1]?.[0] || !Number.isFinite(tension) || tension <= 0)) continue;
        const components = Object.values(wire.bundled_components || {}).map(part => (
          [part?.name, part?.weight, part?.diameter]
        )).sort();
        const spec = { weight: wire.weight, diameter: wire.diameter, components, rows };
        const key = wire.wire_spec;
        result[key] ||= {};
        result[key][mode] ||= new Map();
        result[key][mode].set(JSON.stringify(spec), spec);
      }
    }
    if (!Object.keys(result).length) throw new Error("No matching Communications wires with a 60°F baseline were found.");
    return result;
  }

  function commSag(model, type, mode, span, attachmentDifference) {
    const specs = model?.[commTypes[type]]?.[mode];
    if (!specs?.size) return { status: "no-baseline" };
    if (specs.size !== 1) return { status: "ambiguous-model" };
    const { rows, weight, components } = specs.values().next().value;
    const index = rows.findIndex(([length]) => length >= span);
    if (index === -1 || (index === 0 && rows[0][0] !== span)) return { status: "off-model" };
    const [upper, upperTension] = rows[index];
    const exact = upper === span;
    const [lower, lowerTension] = exact ? rows[index] : rows[index - 1];
    const tension = exact ? upperTension : lowerTension + (upperTension - lowerTension) * (span - lower) / (upper - lower);
    const a = tension / weight;
    const halfSpan = span / (2 * a);
    // Midpoint drop below the chord of a catenary with unequal support elevations.
    const slope = attachmentDifference / 12 / (2 * a * Math.sinh(halfSpan));
    const sag = 24 * a * Math.hypot(1, slope) * Math.sinh(halfSpan / 2) ** 2;
    if (!Number.isFinite(sag)) return { status: "off-model" };
    const bundle = components.map(([name]) => name).filter(Boolean).join(", ");
    const row = exact ? upper + " ft model row" : lower + "–" + upper + " ft model rows (interpolated)";
    return { status: "ok", sag, basis: (mode === "full" ? "Full" : "Slack") +
      " · 60°F, no wind or ice · " + row + (bundle ? " · " + bundle : "") };
  }

  function midpoint(a, b, measured, referenceSag) {
    if (![a, b, measured].every(n => Number.isSafeInteger(n) && n >= 0) ||
      !Number.isSafeInteger(a + b)) return null;
    const average = (a + b) / 2;
    if (measured > average) return null;
    const existingSag = average - measured;
    if (!Number.isFinite(referenceSag)) return { average, existingSag };
    return { average, existingSag, referenceSag, finalHeight: average - referenceSag, excess: existingSag - referenceSag };
  }
  return { inches, format, powerGroups, commGroups, warning, inputState, reference, migrateType, powerSag, readCommModel, commSag, midpoint };
});
