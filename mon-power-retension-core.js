(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MonPowerAssessment = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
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
    const absolute = Math.abs(value);
    return (value < 0 ? "−" : value > 0 ? "+" : "") + Math.floor(absolute / 12) + "′ " + absolute % 12 + "″";
  }
  function compare(existing, proposed, minimum) {
    if (![existing, proposed, minimum].every(n => Number.isSafeInteger(n) && n >= 0)) return null;
    return { existingMargin: existing - minimum, proposedMargin: proposed - minimum, change: proposed - existing };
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
      source: "Mon Power Model (wire classification); " + procedure,
      note: "Classification only. Compare engineering-approved clearance measurements."
    };
    return null;
  }
  function migrateType(mode, data = {}) {
    if (!data || typeof data !== "object") return "";
    if (mode === "power" && data.type === "multiplex") return Object.hasOwn(assemblies, data.wire) ? data.wire : "";
    return reference(mode, data.type) ? data.type : "";
  }
  return { inches, format, compare, powerGroups, commGroups, warning, inputState, reference, migrateType };
});
