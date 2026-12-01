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
        saved[mode] = { type: core.migrateType(mode, data), "span-length": data["span-length"] };
      }
      saved.active = previous.active;
    }
  } catch (_) {}
  const labels = {
    "attachment-a": "Attachment height at pole A",
    "attachment-b": "Attachment height at pole B",
    midpoint: "Measured wire height at span midpoint"
  };
  const messages = {
    "choose-chart": "Select the installed multiplex assembly.",
    "choose-ruling": "This span appears in two sections. Select the applicable ruling span.",
    "off-table": "No exact printed row for this span and section. Consult the original chart.",
    "no-baseline": "No comparable 60°F baseline for this wire and tension case.",
    "ambiguous-model": "This wire has conflicting baseline configurations. Confirm the installed configuration.",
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
  panels.forEach(panel => {
    const mode = panel.dataset.mode;
    const form = panel.querySelector("form");
    const type = form.elements.type;
    const chartPicker = form.elements["chart-id"];
    const reference = panel.querySelector(".wire-reference");
    const chartList = reference.querySelector(".chart-list");
    const summary = panel.querySelector(".result-summary");
    const basis = panel.querySelector(".result-basis");
    const warning = panel.querySelector(".warning");
    const modelInput = panel.querySelector("#comm-model");
    let model;
    {
      const groups = mode === "power" ? core.powerGroups : core.commGroups;
      for (const [label, wires] of Object.entries(groups)) {
        const group = document.createElement("optgroup");
        group.label = label;
        for (const wire of wires) group.append(new Option(wire.wire, wire.type));
        type.append(group);
      }
    }
    panel.querySelectorAll(".measurement").forEach(group => {
      const name = group.dataset.measure;
      const heading = document.createElement("label");
      heading.textContent = labels[name];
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
        input.id = mode + "-" + name + "-" + unit;
        input.name = name + "-" + unit;
        input.setAttribute("aria-label", labels[name] + " (" + unit + ")");
        input.inputMode = "numeric";
        input.placeholder = "0";
        label.append(input);
        fields.append(label);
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
      if (chartPicker) {
        chartPicker.parentElement.hidden = charts.length < 2;
        chartPicker.replaceChildren(new Option("Select assembly", ""),
          ...charts.map(chart => new Option("CS " + chart.id + " — " + chart.wire, chart.id)));
        if (saved[mode]?.type === type.value) chartPicker.value = saved[mode]["chart-id"] || "";
      }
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
      if (chartPicker?.parentElement.hidden) chartPicker.disabled = true;
      panel.classList.toggle("is-blocked", disabled);
      warning.hidden = !notice;
      warning.textContent = notice ? notice.text : "";
      const describe = (lookup, results) => {
        if (lookup.status === "ambiguous-cell") return "The source cell reads " + lookup.printed + ". Confirm the intended sag with FirstEnergy.";
        if (lookup.status === "shaded") return "Shaded chart cell. Consult regional Engineering Services before use.";
        if (lookup.status !== "ok") return messages[lookup.status];
        if (mode === "communications" && !form.elements["baseline-match"].checked) {
          return "Model estimate only. Confirm matching field conditions to screen for excess sag.";
        }
        if (results.excess <= 0) return "The measured sag does not exceed the " + (mode === "power" ? "chart value." : "model estimate.");
        summary.dataset.state = "candidate";
        return "Excess sag of " + core.format(results.excess) +
          ". Candidate for field review. Confirm visible slack is causing the clearance violation and check field feasibility.";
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
      } else if (mode === "communications" && !model) {
        results = core.midpoint(...heights);
        summary.textContent = "Load the Katapult Mon Power Model to estimate reference sag.";
      } else {
        lookup = mode === "power"
          ? core.powerSag(type.value, span, chartPicker.value, form.elements["ruling-span"].value)
          : core.commSag(model, type.value, form.elements["tension-mode"].value, span, heights[1] - heights[0]);
        results = core.midpoint(...heights, lookup.sag);
        summary.textContent = describe(lookup, results);
      }
      panel.querySelectorAll("[data-result]").forEach(el => {
        const value = results?.[el.dataset.result];
        el.textContent = Number.isFinite(value) ? core.format(value) : "—";
      });
      basis.textContent = lookup?.basis || "";
      basis.hidden = !basis.textContent;
      saved[mode] = Object.fromEntries(Array.from(form.elements)
        .filter(element => element.name && element.type !== "checkbox").map(element => [element.name, element.value]));
      persist();
    }
    modelInput?.addEventListener("change", async () => {
      const file = modelInput.files[0];
      const status = panel.querySelector("#model-status");
      model = undefined;
      status.textContent = file ? "Reading model…" : "The file stays in this browser tab.";
      render();
      if (!file) return;
      try {
        const raw = await file.text();
        if (modelInput.files[0] !== file) return;
        model = core.readCommModel(JSON.parse(raw.replace(/^\uFEFF/, "")));
        status.textContent = "Model loaded. Baseline data stays in this browser tab.";
      } catch (error) {
        if (modelInput.files[0] !== file) return;
        status.textContent = error instanceof SyntaxError ? "The selected file is not valid JSON." : error.message;
      }
      render();
    });
    form.addEventListener("input", render);
    form.addEventListener("change", render);
    form.addEventListener("submit", event => event.preventDefault());
    form.addEventListener("reset", () => setTimeout(render, 0));
    render();
  });
  activate(saved.active === 0 ? 0 : 1, false);
})();
