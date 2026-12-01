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
  const powerTypes = {
    "6-duplex": "#6 Duplex — #6 ACSR neutral",
    "4-triplex": "#4 Triplex — #4 AAAC neutral",
    "1-0-triplex": "1/0 Triplex — 1/0 ACSR neutral",
    "4-0-triplex": "4/0 Triplex — 2/0 ACSR neutral",
    "1-0-quadruplex": "1/0 Quadruplex — 1/0 ACSR neutral",
    "4-0-quadruplex": "4/0 Quadruplex — 4/0 ACSR neutral"
  };
  const commTypes = { fiber: "Fiber optic", telco: "Copper", catv: "CATV" };
  const primaryTypes = {
    "primary-4-acsr": "#4 ACSR (Swan)",
    "primary-2-aaac": "#2 AAAC (Ames)",
    "primary-1-0-acsr": "1/0 ACSR (Raven)",
    "primary-336-4-aac": "336.4 kcmil AAC (Tulip)",
    "primary-477-acsr": "477 kcmil ACSR (Pelican)",
    "primary-636-aac": "636 kcmil AAC (Orchid)",
    "primary-795-aac": "795 kcmil AAC (Arbutus)"
  };
  const assemblyNeutralTypes = {
    "neutral-6-acsr": { name: "#6 ACSR", standard: "04-622" },
    "neutral-4-aaac": { name: "#4 AAAC", standard: "04-624" },
    "neutral-2-0-acsr": { name: "2/0 ACSR", standard: "04-628" },
    "neutral-4-0-acsr": { name: "4/0 ACSR", standard: "04-638" }
  };
  const neutralTypes = {
    ...Object.fromEntries(Object.entries(primaryTypes).map(([key, name]) => [key.replace(/^primary-/, "neutral-"), name])),
    ...Object.fromEntries(Object.entries(assemblyNeutralTypes).map(([key, value]) => [key, value.name]))
  };
  const standards = {
    "6-duplex": "04-622", "4-triplex": "04-624", "1-0-triplex": "04-626",
    "4-0-triplex": "04-628", "1-0-quadruplex": "04-636", "4-0-quadruplex": "04-638",
    "primary-4-acsr": "04-600", "primary-2-aaac": "04-601", "primary-1-0-acsr": "04-602",
    "primary-336-4-aac": "04-604", "primary-477-acsr": "04-605",
    "primary-636-aac": "04-606", "primary-795-aac": "04-609"
  };
  function standardFor(type) {
    const id = standards[type.replace(/^neutral-/, "primary-")] || assemblyNeutralTypes[type]?.standard;
    return id ? "CS " + id : "";
  }
  function warning(mode, type) {
    if (mode === "power" && (type === "primary" || type === "open-secondary" || Object.hasOwn(primaryTypes, type))) return { blocked: true, text: "FirstEnergy excludes this conductor type from re-sagging." };
    if (mode === "communications" && (type === "telco" || type === "catv")) return { blocked: false, text: "Cable weight and suitability require engineering review." };
    return null;
  }
  function inputState(mode, type) {
    const notice = warning(mode, type);
    const known = mode === "power" ? Object.hasOwn(powerTypes, type) || Object.hasOwn(neutralTypes, type) : mode === "communications" && Object.hasOwn(commTypes, type);
    return {
      measurementsEnabled: known && !(notice && notice.blocked),
      notice
    };
  }
  function reference(mode, type) {
    if (mode === "power" && Object.hasOwn(powerTypes, type)) return {
      wire: powerTypes[type],
      standard: standardFor(type),
      source: "FirstEnergy Construction Standards, Multiplex Secondary Sag Tables",
      note: "Use the applicable approved standard for engineering review."
    };
    if (mode === "power" && (type === "primary" || type === "open-secondary")) return {
      wire: type === "primary" ? "Primary" : "Open-wire secondary",
      source: "FE411 workflow",
      note: "Excluded from re-sagging."
    };
    if (mode === "power" && Object.hasOwn(primaryTypes, type)) return {
      wire: primaryTypes[type],
      standard: standardFor(type),
      source: "FirstEnergy Construction Standards, Primary Sag Tables",
      note: "Excluded from re-sagging."
    };
    if (mode === "power" && Object.hasOwn(neutralTypes, type)) return {
      wire: neutralTypes[type] + " — Neutral",
      standard: standardFor(type),
      source: Object.hasOwn(assemblyNeutralTypes, type) ? "FirstEnergy Construction Standards, multiplex assembly reference" : "FirstEnergy Construction Standards, bare conductor references; West Virginia MRE Procedure Document",
      note: Object.hasOwn(assemblyNeutralTypes, type) ? "This reference identifies a neutral member of a multiplex assembly, not a standalone bare-neutral sag table." : "Confirm neutral suitability for any field adjustment separately."
    };
    if (mode === "communications" && Object.hasOwn(commTypes, type)) return {
      wire: commTypes[type],
      source: "FE411 workflow, communication re-tensioning guidance",
      note: "Use engineering-approved clearance measurements."
    };
    return null;
  }
  function migrateType(mode, data = {}) {
    if (!data || typeof data !== "object") return "";
    if (mode === "power" && data.type === "multiplex") return Object.hasOwn(powerTypes, data.wire) ? data.wire : "";
    return reference(mode, data.type) ? data.type : "";
  }
  return { inches, format, compare, warning, inputState, reference, migrateType };
});
