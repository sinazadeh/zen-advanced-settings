"use strict";

/* global AdvancedSettingsCatalog, AdvancedSettingsFamilies, AdvancedSettingsPresets */

const catalog = AdvancedSettingsCatalog;
const inZen = typeof Services !== "undefined";
const chromeWindow = inZen ? window.browsingContext?.topChromeWindow : null;
const api = chromeWindow?.ZenAdvancedSettings;
const isActive = () => !!api && chromeWindow?.ZenAdvancedSettings === api;
const list = document.getElementById("list");
const detail = document.getElementById("detail");
const title = document.getElementById("detail-title");
const search = document.getElementById("search");
const count = document.getElementById("count");
let selected = null;
let names = [];
let revealed = false;
let observer = null;
let message = "";
let importGeneration = 0;
const importedPresets = new Map();

const sample = new Map([
  ["browser.ctrlTab.sortByRecentlyUsed", true],
  ["browser.menu.showViewImageInfo", false],
  ["dom.security.https_only_mode", true],
  ["zen.urlbar.behavior", "floating-on-type"],
  ["browser.example.internal", "Private sample value"],
]);

for (const link of document.querySelectorAll(".source-link")) {
  link.addEventListener("click", (event) => {
    if (api?.openSource(link.href)) event.preventDefault();
  });
}

function node(tag, text, className) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function readPref(name, defaults = false) {
  if (!inZen) return defaults ? undefined : sample.get(name);
  const branch = defaults
    ? Services.prefs.getDefaultBranch("")
    : Services.prefs;
  const type = branch.getPrefType(name);
  if (type === Services.prefs.PREF_BOOL) return branch.getBoolPref(name);
  if (type === Services.prefs.PREF_INT) return branch.getIntPref(name);
  if (type === Services.prefs.PREF_STRING) return branch.getStringPref(name);
  return undefined;
}

function format(value) {
  return value === undefined ? "Not available" : JSON.stringify(value);
}

function collect() {
  const userNames = inZen
    ? Services.prefs
        .getChildList("")
        .filter((name) => Services.prefs.prefHasUserValue(name))
    : [...sample.keys()];
  const importedNames = [...importedPresets.values()].flatMap((values) => [
    ...values.keys(),
  ]);
  names = [
    ...new Set([...Object.keys(catalog), ...userNames, ...importedNames]),
  ].sort();
  if (selected && !names.includes(selected)) {
    if (observer) Services.prefs.removeObserver(selected, observer);
    selected = null;
    observer = null;
    revealed = false;
    message = "";
  }
}

function renderList() {
  const query = search.value.trim().toLowerCase();
  const matches = names.filter((name) => {
    const item = Object.hasOwn(catalog, name) ? catalog[name] : null;
    return `${name} ${item?.title ?? ""} ${item?.description ?? ""}`
      .toLowerCase()
      .includes(query);
  });
  count.textContent = `${matches.length} preferences${matches.length > 200 ? "; showing the first 200" : ""}.`;
  list.replaceChildren();
  for (const name of matches.slice(0, 200)) {
    const item = Object.hasOwn(catalog, name) ? catalog[name] : null;
    const button = node("button", undefined, "pref");
    button.type = "button";
    button.setAttribute("aria-current", String(name === selected));
    button.append(node("strong", item?.title ?? name));
    if (item) button.append(node("span", name));
    button.addEventListener("click", () => select(name));
    list.append(button);
  }
}

function addField(dl, label, value) {
  dl.append(node("dt", label), node("dd", value));
}

function renderDetail() {
  detail.replaceChildren();
  if (!selected) {
    title.textContent = "Select a preference";
    return;
  }
  const item = Object.hasOwn(catalog, selected) ? catalog[selected] : null;
  const family = AdvancedSettingsFamilies.find(({ pattern }) =>
    pattern.test(selected),
  );
  title.textContent = item?.title ?? selected;
  detail.append(node("p", selected, "muted"));
  detail.append(
    node(
      "p",
      item?.description ??
        (family
          ? `${family.description} The exact entry has not been individually verified.`
          : "No verified explanation is available yet. This may be browser, extension, account, or profile state."),
    ),
  );
  if (item?.warning) detail.append(node("p", item.warning, "warning"));
  const dl = node("dl");
  if (item) {
    addField(dl, "Current value", format(readPref(selected)));
    addField(dl, "Installed Zen default", format(readPref(selected, true)));
    if (Object.hasOwn(item, "firefox162")) {
      addField(dl, "Firefox 162 release default", format(item.firefox162));
      const currentDefault = readPref(selected, true);
      const matchingVersion =
        inZen && Services.appinfo.platformVersion.split(".")[0] === "162";
      addField(
        dl,
        "Zen comparison",
        matchingVersion && currentDefault !== undefined
          ? currentDefault === item.firefox162
            ? "Same as the Firefox 162 release default."
            : "Different from the Firefox 162 release default; the cause is not established."
          : "Not determined: Firefox and Zen versions and platform defaults can differ.",
      );
    } else {
      addField(dl, "Firefox default / Zen modification", "Not verified");
    }
    for (const recommendation of item.recommendations ?? []) {
      addField(dl, recommendation.source, format(recommendation.value));
    }
    if (!item.recommendations?.length) {
      addField(dl, "Preset recommendations", "Not verified");
    }
  } else {
    addField(
      dl,
      "Current value",
      revealed ? format(readPref(selected)) : "Hidden for privacy",
    );
    addField(dl, "Defaults and recommendations", "Not verified");
  }
  for (const [source, values] of importedPresets) {
    for (const [option, value] of values.get(selected) ?? []) {
      addField(
        dl,
        `Imported ${source}${option ? `: ${option}` : ""} (unverified)`,
        format(value),
      );
    }
  }
  detail.append(dl);
  if (!item && !revealed) {
    const button = node("button", "Reveal value locally");
    button.type = "button";
    button.addEventListener("click", () => {
      revealed = true;
      renderDetail();
    });
    detail.append(button);
  }
  if (item && inZen && typeof readPref(selected) === "boolean") {
    const locked = Services.prefs.prefIsLocked(selected);
    if (!isActive()) {
      detail.append(
        node("p", "Re-enable Advanced Settings to make changes.", "warning"),
      );
    } else if (locked) {
      detail.append(
        node("p", "Locked by your browser configuration.", "warning"),
      );
    } else {
      const current = readPref(selected);
      const button = node("button", `Set to ${!current}`);
      button.type = "button";
      button.addEventListener("click", () => {
        if (!isActive()) {
          renderDetail();
          return;
        }
        if (!window.confirm(`Change ${selected} to ${!current}?`)) return;
        try {
          Services.prefs.setBoolPref(selected, !current);
          message = "Preference changed.";
        } catch (error) {
          console.error(
            "[Advanced Settings] Could not change preference",
            error,
          );
          message =
            "Could not change this preference. Check browser configuration.";
        }
        renderDetail();
      });
      detail.append(button);
      if (Services.prefs.prefHasUserValue(selected)) {
        const hasDefault =
          Services.prefs.getDefaultBranch("").getPrefType(selected) !==
          Services.prefs.PREF_INVALID;
        const reset = node(
          "button",
          hasDefault ? "Reset to browser default" : "Remove user value",
        );
        reset.type = "button";
        reset.addEventListener("click", () => {
          if (!isActive()) {
            renderDetail();
            return;
          }
          if (!window.confirm(`Reset ${selected} to its browser default?`))
            return;
          try {
            Services.prefs.clearUserPref(selected);
            message = "Preference reset.";
          } catch (error) {
            console.error(
              "[Advanced Settings] Could not reset preference",
              error,
            );
            message =
              "Could not reset this preference. Check browser configuration.";
          }
          collect();
          renderList();
          renderDetail();
        });
        detail.append(reset);
      }
    }
  }
  if (message) detail.append(node("p", message, "warning"));
}

function select(name) {
  if (observer) Services.prefs.removeObserver(selected, observer);
  selected = name;
  revealed = false;
  message = "";
  if (inZen) {
    observer = {
      observe(_subject, _topic, changed) {
        if (changed === selected) renderDetail();
      },
    };
    Services.prefs.addObserver(selected, observer);
  }
  renderList();
  renderDetail();
}

search.addEventListener("input", renderList);
document.getElementById("refresh").addEventListener("click", () => {
  collect();
  renderList();
  renderDetail();
});
const presetFile = document.getElementById("preset-file");
const presetStatus = document.getElementById("preset-status");
presetFile.addEventListener("change", async () => {
  const [file] = presetFile.files;
  const source = document.getElementById("preset-source").value;
  const generation = ++importGeneration;
  presetFile.value = "";
  if (!file) return;
  if (file.size > 1024 * 1024) {
    presetStatus.textContent =
      "Could not import: the file is larger than 1 MB.";
    return;
  }
  try {
    const text = await file.text();
    if (generation !== importGeneration) return;
    const result = AdvancedSettingsPresets.parse(text, source === "Smoothfox");
    if (result.values.size === 0) {
      presetStatus.textContent =
        "Could not import: no supported active preferences were found.";
      return;
    }
    importedPresets.set(source, result.values);
    presetStatus.textContent = `Imported ${source}: ${result.values.size} preferences${result.ignored ? `; ${result.ignored} unsupported entries ignored` : ""}. Source and version are not verified.`;
    collect();
    renderList();
    renderDetail();
  } catch {
    console.error(
      "[Advanced Settings] Could not read or parse the selected preset",
    );
    presetStatus.textContent = "Could not read or parse the selected preset.";
  }
});
document.getElementById("clear-presets").addEventListener("click", () => {
  importGeneration++;
  importedPresets.clear();
  presetStatus.textContent = "Imported presets cleared.";
  collect();
  renderList();
  renderDetail();
});
window.addEventListener("unload", () => {
  if (observer) Services.prefs.removeObserver(selected, observer);
});
document.getElementById("sample-note").hidden = inZen;
collect();
renderList();
