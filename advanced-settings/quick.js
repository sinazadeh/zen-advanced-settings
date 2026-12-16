"use strict";

/* global AdvancedSettingsCatalog, AdvancedSettingsSections, AdvancedSettingsPresets, applyChanges, changeListeners, hasProfileValue, inZen, node, readPref, resetList, search, statusFilter, writeBlockedReason */

// The Settings view: a short list of catalogued settings with plain-language
// controls. Everything else stays in the All preferences view.
(() => {
  const catalog = AdvancedSettingsCatalog;
  const entries = Object.entries(catalog).filter(([, item]) => item.control);
  const riskLabels = {
    tradeoff: "Has a trade-off",
    "may-break-sites": "May affect some sites",
  };
  const quickView = document.getElementById("quick-view");
  const allView = document.getElementById("all-view");
  const tabSettings = document.getElementById("tab-settings");
  const tabAll = document.getElementById("tab-all");
  const quickSearch = document.getElementById("quick-search");
  const showExpert = document.getElementById("show-expert");
  const resetAll = document.getElementById("reset-all");
  const suggestions = document.getElementById("suggestions");
  const suggestionList = document.getElementById("suggestion-list");
  const presetList = document.getElementById("preset-list");
  const presetPreview = document.getElementById("preset-preview");
  const sectionsHost = document.getElementById("quick-sections");
  const empty = document.getElementById("quick-empty");
  let openPreset = null;
  let skipped = new Set();
  const openDetails = new Set();
  let renderTimer = null;
  let observer = null;
  const observed = [];

  const idFor = (name) => `setting-${name.replace(/[^a-z0-9]+/gi, "-")}`;

  function platformAllows(item) {
    return (
      !item.platforms || !inZen || item.platforms.includes(Services.appinfo.OS)
    );
  }

  // A preference that does not exist in this browser has nothing to change.
  function isAvailable(name, item) {
    if (!platformAllows(item)) return false;
    return (
      !inZen ||
      readPref(name) !== undefined ||
      readPref(name, true) !== undefined
    );
  }

  function stateOf(name) {
    const current = readPref(name);
    const installedDefault = readPref(name, true);
    return {
      current,
      installedDefault,
      changed: hasProfileValue(name) && current !== installedDefault,
    };
  }

  function plural(count, singular, pluralForm = `${singular}s`) {
    return `${count} ${count === 1 ? singular : pluralForm}`;
  }

  // Raw numbers are meaningless without their unit, so show them with one:
  // durations in the largest whole unit and counts with their noun.
  function formatUnit(value, unit) {
    if (typeof value !== "number") return String(value);
    if (unit === "seconds" || unit === "milliseconds") {
      const seconds = unit === "seconds" ? value : value / 1000;
      for (const [name, size] of [
        ["day", 86400],
        ["hour", 3600],
        ["minute", 60],
      ]) {
        if (seconds >= size && seconds % size === 0) {
          return plural(seconds / size, name);
        }
      }
      return plural(seconds, "second");
    }
    if (unit === "tabs") return plural(value, "tab");
    if (unit === "connections") return plural(value, "connection");
    if (unit === "bytes") return plural(value, "byte");
    if (unit === "MB") return `${value} MB`;
    return String(value);
  }

  function describeValue(item, value) {
    if (value === undefined) return "Not available";
    if (item.control.type === "toggle") return value ? "On" : "Off";
    if (item.control.unit) return formatUnit(value, item.control.unit);
    const option = item.control.options.find((entry) => entry.value === value);
    return option ? option.label : String(value);
  }

  function currentLabel(name, item) {
    const state = stateOf(name);
    if (state.changed) return describeValue(item, state.current);
    if (state.current === undefined) return "Browser default";
    return `${describeValue(item, state.current)} (browser default)`;
  }

  function badge(text, className) {
    return node("span", text, `badge ${className}`);
  }

  function matchesQuery(name, item, query) {
    if (!query) return true;
    return `${item.title} ${item.description} ${name} ${item.group}`
      .toLowerCase()
      .includes(query);
  }

  function resetButton(name, item) {
    const reset = node("button", "Reset");
    reset.type = "button";
    reset.id = `reset-${idFor(name)}`;
    reset.setAttribute("aria-label", `Reset ${item.title}`);
    reset.addEventListener("click", () => {
      applyChanges(`Reset “${item.title}”`, [{ name, reset: true }]);
    });
    return reset;
  }

  function addDetails(text, name, item, state) {
    const details = node("details");
    details.open = openDetails.has(name);
    details.addEventListener("toggle", () => {
      if (details.open) openDetails.add(name);
      else openDetails.delete(name);
    });
    details.append(node("summary", "Details"));
    const dl = node("dl");
    const add = (label, value) =>
      dl.append(node("dt", label), node("dd", value));
    add("Preference", name);
    add("Current value", describeValue(item, state.current));
    add(
      "Installed browser default",
      describeValue(item, state.installedDefault),
    );
    for (const recommendation of item.recommendations ?? []) {
      add(
        `${recommendation.source} suggests`,
        describeValue(item, recommendation.value),
      );
    }
    details.append(dl);
    text.append(details);
  }

  function buildControl(name, item, state, blocked) {
    const id = idFor(name);
    if (item.control.type === "toggle") {
      const input = node("input");
      input.type = "checkbox";
      input.id = id;
      input.setAttribute("role", "switch");
      input.checked = state.current === true;
      input.disabled = Boolean(blocked);
      input.addEventListener("change", () => {
        applyChanges(`Turned ${input.checked ? "on" : "off"} “${item.title}”`, [
          { name, value: input.checked },
        ]);
      });
      return input;
    }
    const select = node("select");
    select.id = id;
    select.disabled = Boolean(blocked);
    const options = [
      {
        key: "default",
        label:
          state.installedDefault === undefined
            ? "Browser default"
            : `Browser default (${describeValue(item, state.installedDefault)})`,
      },
      ...item.control.options.map((option, index) => ({
        key: String(index),
        label: item.control.unit
          ? formatUnit(option.value, item.control.unit)
          : option.label,
        value: option.value,
      })),
    ];
    const selectedOption = options.find(
      (option) => option.key !== "default" && option.value === state.current,
    );
    const custom = state.changed && !selectedOption;
    if (custom) {
      options.push({
        key: "custom",
        label: `Custom (${describeValue(item, state.current)})`,
      });
    }
    for (const option of options) {
      const element = node("option", option.label);
      element.value = option.key;
      select.append(element);
    }
    select.value = !state.changed
      ? "default"
      : custom
        ? "custom"
        : selectedOption.key;
    select.addEventListener("change", () => {
      const option = options.find((entry) => entry.key === select.value);
      if (!option || option.key === "custom") return;
      if (option.key === "default") {
        applyChanges(`Reset “${item.title}” to the browser default`, [
          { name, reset: true },
        ]);
      } else {
        applyChanges(`Set “${item.title}” to ${option.label}`, [
          { name, value: option.value },
        ]);
      }
    });
    return select;
  }

  function buildSetting(name, item) {
    const state = stateOf(name);
    const blocked = writeBlockedReason(name);
    const row = node("div", undefined, "setting");
    const text = node("div", undefined, "setting-text");
    const label = node("label", item.title, "setting-title");
    label.setAttribute("for", idFor(name));
    text.append(label);
    const badges = node("div", undefined, "badges");
    if (state.changed) badges.append(badge("Changed", "override"));
    if (riskLabels[item.risk]) {
      badges.append(badge(riskLabels[item.risk], "changed"));
    }
    if (item.tier === "expert") badges.append(badge("Expert", "state"));
    if (item.platforms) badges.append(badge("Windows only", "state"));
    if (item.evidence === "name") {
      badges.append(badge("Description unverified", "unverified"));
    }
    if (badges.children.length) text.append(badges);
    text.append(node("p", item.description, "setting-description"));
    if (item.warning) text.append(node("p", item.warning, "warning"));
    if (blocked && inZen) text.append(node("p", blocked, "warning"));
    addDetails(text, name, item, state);
    const controls = node("div", undefined, "setting-control");
    controls.append(buildControl(name, item, state, blocked));
    if (state.changed && !blocked) controls.append(resetButton(name, item));
    row.append(text, controls);
    return row;
  }

  function renderSections() {
    const query = quickSearch.value.trim().toLowerCase();
    const includeExpert = showExpert.checked || Boolean(query);
    sectionsHost.replaceChildren();
    let shown = 0;
    for (const section of AdvancedSettingsSections) {
      const matching = entries.filter(
        ([name, item]) =>
          item.section === section.id &&
          isAvailable(name, item) &&
          (includeExpert || item.tier !== "expert") &&
          matchesQuery(name, item, query),
      );
      if (!matching.length) continue;
      const card = node("section", undefined, "card");
      card.append(node("h2", section.title), node("p", section.description));
      const groups = [...new Set(matching.map(([, item]) => item.group))];
      for (const group of groups) {
        card.append(node("h3", group, "category-heading"));
        for (const [name, item] of matching) {
          if (item.group === group) card.append(buildSetting(name, item));
        }
      }
      sectionsHost.append(card);
      shown += matching.length;
    }
    empty.hidden = shown > 0;
  }

  function recommendedValue(item) {
    return (item.recommendations ?? []).find((recommendation) =>
      item.control.type === "toggle"
        ? typeof recommendation.value === "boolean"
        : item.control.options.some(
            (option) => option.value === recommendation.value,
          ),
    );
  }

  function renderSuggestions() {
    suggestionList.replaceChildren();
    const picks = entries
      .filter(([name, item]) => {
        const recommendation = recommendedValue(item);
        return (
          item.section === "performance" &&
          item.tier !== "expert" &&
          recommendation &&
          isAvailable(name, item) &&
          !writeBlockedReason(name) &&
          readPref(name) !== recommendation.value
        );
      })
      .slice(0, 4);
    suggestions.hidden = picks.length === 0;
    for (const [name, item] of picks) {
      const recommendation = recommendedValue(item);
      const row = node("div", undefined, "setting");
      const text = node("div", undefined, "setting-text");
      text.append(
        node("strong", item.title),
        node(
          "p",
          `${recommendation.source} suggests: ${describeValue(item, recommendation.value)}. Now: ${currentLabel(name, item)}.`,
          "muted",
        ),
      );
      const apply = node("button", "Apply");
      apply.type = "button";
      apply.setAttribute("aria-label", `Apply suggestion for ${item.title}`);
      apply.addEventListener("click", () => {
        applyChanges(`Changed “${item.title}”`, [
          { name, value: recommendation.value },
        ]);
      });
      const controls = node("div", undefined, "setting-control");
      controls.append(apply);
      row.append(text, controls);
      suggestionList.append(row);
    }
  }

  function presetRows(preset) {
    return Object.entries(preset.values)
      .map(([name, value]) => ({ name, value, item: catalog[name] }))
      .filter(({ name, item }) => item && isAvailable(name, item))
      .map((row) => ({
        ...row,
        already: readPref(row.name) === row.value,
        blocked: writeBlockedReason(row.name),
      }));
  }

  function renderPresets() {
    presetList.replaceChildren();
    for (const preset of AdvancedSettingsPresets) {
      const card = node("div", undefined, "preset");
      card.append(
        node("strong", preset.title),
        node("p", preset.description, "setting-description"),
        node("p", `Source: ${preset.source}`, "muted"),
      );
      const preview = node("button", "Preview changes");
      preview.type = "button";
      preview.setAttribute("aria-label", `Preview ${preset.title}`);
      preview.addEventListener("click", () => {
        openPreset = preset.id;
        skipped = new Set();
        renderPreview();
      });
      card.append(preview);
      presetList.append(card);
    }
  }

  function renderPreview() {
    presetPreview.replaceChildren();
    const preset = AdvancedSettingsPresets.find(({ id }) => id === openPreset);
    presetPreview.hidden = !preset;
    if (!preset) return;
    presetPreview.append(
      node("h3", `Preview: ${preset.title}`),
      node(
        "p",
        "Nothing changes until you apply. Untick anything you do not want; you can undo afterwards.",
        "muted",
      ),
    );
    const rows = presetRows(preset);
    const chosen = [];
    for (const row of rows) {
      const line = node("label", undefined, "preview-row");
      const box = node("input");
      box.type = "checkbox";
      box.id = `preview-${idFor(row.name)}`;
      const selectable = !row.already && !row.blocked;
      box.disabled = !selectable;
      box.checked = selectable && !skipped.has(row.name);
      if (box.checked) chosen.push(row);
      box.addEventListener("change", () => {
        if (box.checked) skipped.delete(row.name);
        else skipped.add(row.name);
        renderPreview();
      });
      const detail = row.already
        ? `Already ${describeValue(row.item, row.value)}`
        : row.blocked ||
          `${currentLabel(row.name, row.item)} → ${describeValue(row.item, row.value)}`;
      line.append(
        box,
        node("span", row.item.title),
        node("span", detail, "muted"),
      );
      presetPreview.append(line);
    }
    if (
      preset.id === "stronger-privacy" ||
      rows.some((row) => row.item.warning)
    ) {
      presetPreview.append(
        node(
          "p",
          "Some of these settings have trade-offs; see each setting's note.",
          "warning",
        ),
      );
    }
    const apply = node("button", `Apply ${chosen.length} selected`);
    apply.type = "button";
    apply.disabled = chosen.length === 0;
    apply.addEventListener("click", () => {
      openPreset = null;
      applyChanges(
        `Applied “${preset.title}” (${chosen.length} setting${chosen.length === 1 ? "" : "s"})`,
        chosen.map(({ name, value }) => ({ name, value })),
      );
    });
    const cancel = node("button", "Cancel");
    cancel.type = "button";
    cancel.addEventListener("click", () => {
      openPreset = null;
      renderPreview();
    });
    const actions = node("div", undefined, "controls");
    actions.append(apply, cancel);
    presetPreview.append(actions);
  }

  // Settings this page could reset: changed from the default and not locked.
  function resettable() {
    return entries.filter(
      ([name, item]) =>
        isAvailable(name, item) &&
        stateOf(name).changed &&
        !writeBlockedReason(name),
    );
  }

  function render() {
    renderTimer = null;
    const focusId = document.activeElement?.id;
    renderSuggestions();
    renderSections();
    renderPreview();
    const changedCount = resettable().length;
    resetAll.disabled = changedCount === 0;
    resetAll.textContent = changedCount
      ? `Reset ${changedCount} changed setting${changedCount === 1 ? "" : "s"} to defaults`
      : "Reset changed settings to defaults";
    if (focusId) {
      // A Reset button disappears once it has done its job; keep focus on
      // the setting's own control.
      (
        document.getElementById(focusId) ??
        document.getElementById(focusId.replace(/^reset-/, ""))
      )?.focus?.();
    }
  }

  function scheduleRender() {
    if (renderTimer === null) renderTimer = setTimeout(render, 50);
  }

  function setView(view) {
    const settings = view === "settings";
    quickView.hidden = !settings;
    allView.hidden = settings;
    tabSettings.setAttribute("aria-current", String(settings));
    tabAll.setAttribute("aria-current", String(!settings));
  }

  tabSettings.addEventListener("click", () => setView("settings"));
  tabAll.addEventListener("click", () => setView("all"));
  quickSearch.addEventListener("input", render);
  showExpert.addEventListener("change", render);
  document.getElementById("search-all").addEventListener("click", () => {
    search.value = quickSearch.value;
    statusFilter.value = "all";
    resetList();
    setView("all");
  });
  resetAll.addEventListener("click", () => {
    const changes = resettable().map(([name]) => ({ name, reset: true }));
    if (changes.length) {
      applyChanges(
        `Reset ${changes.length} setting${changes.length === 1 ? "" : "s"} to the browser default`,
        changes,
      );
    }
  });

  changeListeners.add(render);
  renderPresets();
  setView("settings");
  render();

  if (inZen) {
    observer = { observe: scheduleRender };
    for (const [name] of entries) {
      try {
        Services.prefs.addObserver(name, observer);
        observed.push(name);
      } catch {
        // The page still works without live updates for this preference.
      }
    }
  }
  window.addEventListener("unload", () => {
    clearTimeout(renderTimer);
    changeListeners.delete(render);
    for (const name of observed) {
      try {
        Services.prefs.removeObserver(name, observer);
      } catch {
        // Nothing to clean up if the observer is already gone.
      }
    }
  });
})();
