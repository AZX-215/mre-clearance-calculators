(function () {
  "use strict";
  const core = window.MonPowerAssessment;
  const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
  const panels = Array.from(document.querySelectorAll('[role="tabpanel"]'));
  const chartTemplate = document.getElementById("chart-template");
  const key = "mon-power-assessment-v1";
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(key) || "{}") || {}; } catch (_) {}
  const labels = { existing: "Existing measured clearance", proposed: "Engineering-approved proposed clearance", minimum: "Applicable minimum clearance" };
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
    const reference = panel.querySelector(".wire-reference");
    const chartList = reference.querySelector(".chart-list");
    const summary = panel.querySelector(".result-summary");
    const warning = panel.querySelector(".warning");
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
        input.inputMode = "numeric";
        input.placeholder = "0";
        label.append(input);
        fields.append(label);
      });
      group.append(fields);
    });
    Object.entries(saved[mode] || {}).forEach(([name, value]) => {
      if (form.elements[name] && typeof value === "string") form.elements[name].value = value;
    });
    type.value = core.migrateType(mode, saved[mode]);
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
      form.querySelectorAll(".measurement input, input[name=\"span-length\"]").forEach(input => { input.disabled = disabled; });
      panel.classList.toggle("is-blocked", disabled);
      warning.hidden = !notice;
      warning.textContent = notice ? notice.text : "";
      const values = Object.keys(labels).map(name => core.inches(form.elements[name + "-feet"].value, form.elements[name + "-inches"].value));
      const results = state.measurementsEnabled && form.checkValidity() ? core.compare(...values) : null;
      panel.querySelectorAll("[data-result]").forEach(el => { el.textContent = results ? core.format(results[el.dataset.result]) : "—"; });
      summary.dataset.state = "";
      if (!type.value) summary.textContent = "Select a wire or conductor type.";
      else if (notice && notice.blocked) summary.textContent = "Assessment unavailable for this type.";
      else if (!results) summary.textContent = "Enter all three measurements in whole feet and inches.";
      else {
        const meets = results.proposedMargin >= 0;
        summary.dataset.state = meets ? "meets" : "below";
        summary.textContent = meets ? "Proposed clearance meets the entered minimum." : "Proposed clearance is below the entered minimum.";
      }
      saved[mode] = Object.fromEntries(Array.from(form.elements).filter(element => element.name).map(element => [element.name, element.value]));
      persist();
    }
    form.addEventListener("input", render);
    form.addEventListener("change", render);
    form.addEventListener("submit", event => event.preventDefault());
    form.addEventListener("reset", () => setTimeout(render, 0));
    render();
  });
  activate(saved.active === 1 ? 1 : 0, false);
})();
