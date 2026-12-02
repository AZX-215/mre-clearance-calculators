(function () {
  "use strict";
  const core = window.MonPowerAssessment;
  const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
  const panels = Array.from(document.querySelectorAll('[role="tabpanel"]'));
  const chartTemplate = document.getElementById("chart-template");
  const key = "mon-power-sag-v1";
  let saved = {};
  try {
    const current = localStorage.getItem(key);
    if (current) saved = JSON.parse(current) || {};
    else {
      const previous = JSON.parse(localStorage.getItem("mon-power-assessment-v1") || "{}") || {};
      for (const mode of ["communications", "power"]) {
        const data = previous[mode] || {};
        saved[mode] = { type: data.type, wire: data.wire, "span-length": data["span-length"] };
      }
      saved.active = previous.active;
    }
  } catch (_) {}
  const labels = {
    "attachment-a": "Attachment height at pole A",
    "attachment-b": "Attachment height at pole B",
    midpoint: "Midspan wire height"
  };
  const messages = {
    "off-table": "The span is outside the chart’s printed range. Consult the original chart.",
    "no-baseline": "No comparable 60°F baseline for this wire and tension case.",
    "off-model": "This span is outside the selected model table."
  };
  function activate(index, focus) {
    tabs.forEach((tab, i) => {
      tab.setAttribute("aria-selected", String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      panels[i].hidden = i !== index;
    });
    if (focus) tabs[index].focus();
    saved.active = index;
    persist();
  }
  function persist() { try { localStorage.setItem(key, JSON.stringify(saved)); } catch (_) {} }
  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => activate(i, false));
    tab.addEventListener("keydown", event => {
      const next = { ArrowLeft: (i + tabs.length - 1) % tabs.length, ArrowRight: (i + 1) % tabs.length, Home: 0, End: tabs.length - 1 }[event.key];
      if (next !== undefined) { event.preventDefault(); activate(next, true); }
    });
  });
  function displayWireName(wire, mode) {
    if (mode !== "power") return wire.wire;
    const multiplex = {
      "6-duplex": "#6 ACSR DPX",
      "4-triplex": "#4 AAAC TPX",
      "1-0-triplex": "1/0 ACSR TPX",
      "4-0-triplex": "4/0 ACSR TPX",
      "1-0-quadruplex": "1/0 ACSR QPX",
      "4-0-quadruplex": "4/0 ACSR QPX"
    };
    if (Object.hasOwn(multiplex, wire.type)) return multiplex[wire.type];
    if (wire.type.startsWith("neutral-")) {
      const match = wire.wire.match(/^(ACSR|AAAC|AAC|CU|COPPERWELD)\s+(\S+)/i);
      if (match) return match[2] + " " + (match[1].toUpperCase() === "COPPERWELD" ? "Copperweld" : match[1].toUpperCase());
    }
    if (wire.type.startsWith("primary-")) return wire.wire.replace(/\s*\([^)]*\)\s*$/, "").replace(/\s+kcmil\s+/i, " ");
    return wire.wire;
  }
  panels.forEach(panel => {
    const mode = panel.dataset.mode;
    const form = panel.querySelector("form");
    const type = form.elements.type;
    const ruling = form.elements["ruling-span"];
    const reference = panel.querySelector(".wire-reference");
    const chartList = reference.querySelector(".chart-list");
    const summary = panel.querySelector(".result-summary");
    const basis = panel.querySelector(".result-basis");
    const warning = panel.querySelector(".warning");
    const midspan = panel.querySelector(".midspan-estimate");
    {
      const groups = mode === "power" ? core.powerGroups : core.commGroups;
      for (const [label, wires] of Object.entries(groups)) {
        const group = document.createElement("optgroup");
        group.label = label;
        for (const wire of wires) group.append(new Option(displayWireName(wire, mode), wire.type));
        type.append(group);
      }
    }
    panel.querySelectorAll(".measurement").forEach(group => {
      const name = group.dataset.measure;
      const heading = document.createElement("label");
      heading.textContent = labels[name];
      if (name !== "midpoint") {
        const poleLetter = document.createElement("strong");
        poleLetter.className = "pole-letter";
        poleLetter.textContent = labels[name].slice(-1);
        heading.replaceChildren(labels[name].slice(0, -1), poleLetter);
      }
      heading.htmlFor = mode + "-" + name + "-feet";
      group.append(heading);
      const fields = document.createElement("div");
      fields.className = "measurement-fields";
      ["feet", "inches"].forEach(unit => {
        const label = document.createElement("label");
        label.textContent = unit === "feet" ? "Feet" : "Inches";
        const input = document.createElement("input");
        input.type = "number";
        input.min = "0";
        input.step = "1";
        if (unit === "inches") input.max = "11";
        input.dataset.numberPicker = unit === "feet" ? "height" : "whole-inches";
        input.id = mode + "-" + name + "-" + unit;
        input.name = name + "-" + unit;
        input.setAttribute("aria-label", labels[name] + " (" + unit + ")");
        input.inputMode = "numeric";
        input.placeholder = "0";
        label.htmlFor = input.id;
        const field = document.createElement("div");
        field.append(label, input);
        fields.append(field);
      });
      group.append(fields);
    });
    const restored = saved[mode] || {};
    Object.entries(restored).forEach(([name, value]) => {
      if (form.elements[name] && typeof value === "string") form.elements[name].value = value;
    });
    type.value = core.migrateType(mode, restored);
    let lastType;
    function renderReference() {
      if (lastType === type.value) return;
      lastType = type.value;
      const source = core.reference(mode, type.value);
      const charts = source?.charts || [];
      reference.hidden = !source;
      if (!source) reference.open = false;
      reference.querySelectorAll("[data-reference]").forEach(element => {
        element.textContent = element.dataset.reference === "standard"
          ? charts.map(chart => "CS " + chart.id).join(" / ")
          : source?.[element.dataset.reference] || "";
      });
      if (!chartList) return;
      chartList.replaceChildren(...charts.map(chart => {
        const figure = chartTemplate.content.cloneNode(true);
        const title = "CS " + chart.id + " — " + chart.title;
        const path = "references/firstenergy/cs-" + chart.id;
        figure.querySelector("h3").textContent = title;
        const pdf = figure.querySelector("a");
        pdf.href = path + ".pdf";
        pdf.setAttribute("aria-label", "Open original PDF for " + title);
        const image = figure.querySelector("img");
        image.alt = title + ". Includes all three ruling-span tables, shading, and notes.";
        image.src = path + ".png";
        return figure;
      }));
    }
    function render() {
      const state = core.inputState(mode, type.value);
      const notice = state.notice;
      renderReference();
      const disabled = !state.measurementsEnabled;
      form.querySelectorAll("input, select:not([name=type])").forEach(input => { input.disabled = disabled; });
      if (ruling && !core.reference(mode, type.value)?.charts?.length) ruling.disabled = true;
      panel.classList.toggle("is-blocked", disabled);
      warning.hidden = !notice;
      warning.classList.toggle("is-exclusion", Boolean(notice?.exclusion));
      warning.textContent = notice ? notice.text : "";
      const describe = (lookup, results) => {
        if (lookup.status === "ambiguous-cell") return "The source cell reads " + lookup.printed + ". Confirm the intended sag with FirstEnergy.";
        if (lookup.status === "shaded") return "Shaded chart cell. Consult regional Engineering Services before use.";
        if (lookup.status !== "ok") return lookup.message || messages[lookup.status];
        if (mode === "communications" && !form.elements["baseline-match"].checked) {
          return "Model estimate only. Confirm matching field conditions to screen for excess sag.";
        }
        if (results.excess <= 0) return "The measured sag does not exceed the " + (mode === "power" ? "chart value." : "model estimate.");
        const excess = "Excess sag of " + core.format(results.excess) + ".";
        if (notice?.exclusion) return excess + " Reference only.";
        summary.dataset.state = "candidate";
        return excess + " Candidate for re-tensioning.";
      };
      const heights = Object.keys(labels).map(name => core.inches(form.elements[name + "-feet"].value, form.elements[name + "-inches"].value));
      const span = form.elements["span-length"].valueAsNumber;
      let results;
      let lookup;
      summary.dataset.state = "";
      if (!type.value) summary.textContent = "Select a wire or conductor type.";
      else if (notice && notice.blocked) summary.textContent = "Assessment unavailable for this type.";
      else if (!(span > 0) || heights.includes(null) || !form.checkValidity()) {
        summary.textContent = "Enter a positive span length and all three heights in whole feet and inches.";
      } else if (!core.midpoint(...heights)) {
        summary.textContent = "Check the geometry. The measured midpoint cannot be above the average attachment height.";
      } else {
        lookup = mode === "power"
          ? core.powerSag(type.value, span, ruling.value)
          : core.commSag(type.value, form.elements["tension-mode"].value, span, heights[1] - heights[0]);
        results = core.midpoint(...heights, lookup.sag);
        summary.textContent = describe(lookup, results);
      }
      panel.querySelectorAll("[data-result]").forEach(el => {
        const value = results?.[el.dataset.result];
        el.textContent = Number.isFinite(value) ? core.format(value) : "—";
      });
      if (midspan) {
        const isProposal = summary.dataset.state === "candidate";
        midspan.classList.toggle("is-proposed", isProposal);
        midspan.querySelector(".k").textContent = isProposal ? "Estimated max re-tensioned midspan height" : "Midspan height estimate";
        midspan.querySelector(".ice-note").hidden = !Number.isFinite(results?.finalHeight);
      }
      basis.textContent = lookup?.basis || "";
      basis.hidden = !basis.textContent;
      saved[mode] = Object.fromEntries(Array.from(form.elements)
        .filter(element => element.name && element.type !== "checkbox").map(element => [element.name, element.value]));
      persist();
    }
    form.addEventListener("input", render);
    form.addEventListener("change", render);
    form.addEventListener("submit", event => event.preventDefault());
    form.addEventListener("reset", () => setTimeout(render, 0));
    render();
  });
  activate(saved.active === 0 ? 0 : 1, false);
})();
