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
  function warning(mode, type, wire) {
    if (mode === "power" && (type === "primary" || type === "open-secondary")) return { blocked: true, text: "FirstEnergy excludes this conductor type from re-sagging." };
    if (mode === "power" && type === "other") return { blocked: true, text: "Conductor eligibility requires engineering review." };
    if (mode === "power" && type === "multiplex" && wire === "other") return { blocked: true, text: "Wire type requires engineering review." };
    if (mode === "communications" && type === "other") return { blocked: true, text: "Wire type requires engineering review." };
    if (mode === "communications" && (type === "telco" || type === "catv")) return { blocked: false, text: "Cable weight and suitability require engineering review." };
    return null;
  }
  function inputState(mode, type, wire) {
    const notice = warning(mode, type, wire);
    const needsWire = mode === "power" && type === "multiplex";
    return {
      wireEnabled: needsWire,
      measurementsEnabled: Boolean(type) && !(notice && notice.blocked) && (!needsWire || Boolean(wire)),
      notice
    };
  }
  return { inches, format, compare, warning, inputState };
});
