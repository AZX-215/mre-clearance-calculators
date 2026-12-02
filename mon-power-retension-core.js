(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./mon-power-sag-data.js"), require("./mon-power-comm-data.js"));
  } else root.MonPowerAssessment = factory(root.MonPowerSagRows, root.MonPowerCommBaselines);
})(globalThis, function (sagRows, commBaselines) {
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
  const formerAssemblyChoices = {
    "neutral-6-acsr": "6-duplex",
    "neutral-4-aaac": "4-triplex",
    "neutral-2-0-acsr": "4-0-triplex",
    "neutral-4-0-acsr": "4-0-quadruplex"
  };
  const neutralCatalog = [
    ["4-copperweld", "COPPERWELD #4 (1/2)"],
    ["6-copperweld", "COPPERWELD #6 (1/2)"],
    ["6-cu", "CU #6 (1/0)"],
    ["2-cu", "CU #2 (7/0)"],
    ["1-cu", "CU #1 (7/0)"],
    ["1-0-cu", "CU 1/0 (7/0)"],
    ["4-acsr", 'ACSR #4 "SWAN" (6/1)'],
    ["2-acsr", 'ACSR #2 "SPARATE" (7/1)'],
    ["1-0-acsr", 'ACSR 1/0 "RAVEN" (6/1)'],
    ["3-0-acsr", 'ACSR 3/0 "PIGEON" (6/1)'],
    ["336-4-acsr", 'ACSR 336.4 "MERLIN" (18/1)'],
    ["477-acsr", 'ACSR 477 "PELICAN" (18/1)'],
    ["2-aaac", 'AAAC #2 "AMES" (7/0)'],
    ["3-0-aaac", 'AAAC 3/0 "AMHERST" (7/0)'],
    ["336-4-aac", 'AAC 336.4 "TULIP" (19/0)'],
    ["397-5-aac", 'AAC 397.5 "CANNA" (19/0)'],
    ["556-5-aac", 'AAC 556.5 "DAHLIA" (19/0)'],
    ["636-aac", 'AAC 636 "ORCHID" (37/0)'],
    ["795-aac", 'AAC 795 "ABUTUS" (37/0)']
  ];
  const exclusion = "The West Virginia MRE procedure excludes this conductor category from re-sagging.";
  const assemblySource = "FirstEnergy Construction Standards, multiplex assembly sag tables";
  const bareSource = "FirstEnergy Construction Standards, standalone bare-conductor sag tables";
  const neutralSource = "Katapult Mon Power Model, Wire Specs";
  const missingNeutralChart = "No verified FirstEnergy 32°F final-sag chart for this standalone neutral.";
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
    "Neutral — standalone bare": neutralCatalog.map(([type, wire]) => {
      const chart = bare.find(sheet => sheet.type === type && sheet.bareNeutral);
      return {
        type: "neutral-" + type,
        wire,
        charts: chart ? [chart] : [],
        source: chart ? neutralSource + " · " + bareSource : neutralSource,
        note: chart ? "The sheet includes a bare-neutral note. Verify the installed wire and applicable notes."
          : "Verify that this wire is the installed standalone neutral. " + missingNeutralChart
      };
    }),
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
    if (mode === "power") {
      if (data.type === "multiplex") return Object.hasOwn(assemblies, data.wire) ? data.wire : "";
      if (Object.hasOwn(formerAssemblyChoices, data.type)) return formerAssemblyChoices[data.type];
      if (data.type === "neutral-1-0-acsr-assembly") {
        if (data["chart-id"] === "04-626") return "1-0-triplex";
        if (data["chart-id"] === "04-636") return "1-0-quadruplex";
        return "";
      }
    }
    return reference(mode, data.type) ? data.type : "";
  }
  function powerSag(type, span, ruling) {
    const wire = reference("power", type);
    if (!wire || wire.excluded) return { status: "excluded" };
    const chart = wire.charts[0];
    if (!chart) return { status: "no-chart", message: missingNeutralChart };
    const sections = sagRows[chart.id];
    const printedSpans = Object.values(sections).flatMap(rows => Object.keys(rows).map(Number)).sort((a, b) => a - b);
    if (!Number.isFinite(span) || span < printedSpans[0] || span > printedSpans.at(-1)) return { status: "off-table" };
    const upperIndex = printedSpans.findIndex(value => value >= span);
    const upper = printedSpans[upperIndex];
    const lower = printedSpans[upperIndex - 1];
    const row = upperIndex > 0 && span - lower < upper - span ? lower : upper;
    const rowLabel = row + " ft chart row";
    const rowSections = Object.entries(sections).filter(([, rows]) => Object.hasOwn(rows, row));
    const matches = ruling ? rowSections.filter(([section]) => section === ruling) : rowSections;
    if (matches.length > 1) return {
      status: "choose-ruling", message: "The " + rowLabel + " appears in two sections. Select the applicable ruling span."
    };
    if (!matches.length) {
      const choices = rowSections.map(([section]) => section + " ft").join(" or ");
      return { status: "wrong-ruling", message: "The nearest printed row is " + row + " ft. Select the " + choices + " ruling-span section." };
    }
    const [section, rows] = matches[0];
    const [sag, note] = rows[row];
    const spanBasis = row === span ? rowLabel : span + " ft entered → " + rowLabel;
    const basis = "CS " + chart.id + " · " + section + " ft ruling span · 32°F final sag · " + spanBasis;
    if (sag === null) return { status: "ambiguous-cell", basis, printed: note };
    return { status: note ? "shaded" : "ok", basis, sag };
  }

  function commSag(type, mode, span, attachmentDifference) {
    const spec = commBaselines?.[type];
    if (!spec || (mode !== "full" && mode !== "slack")) return { status: "no-baseline" };
    const { weight, bundle } = spec;
    const rows = spec[mode];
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
  return { inches, format, powerGroups, commGroups, warning, inputState, reference, migrateType, powerSag, commSag, midpoint };
});
