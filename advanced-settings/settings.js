"use strict";

/* global AdvancedSettingsCatalog, AdvancedSettingsFamilies, ZenPublishedDefaults, ZenPublishedDefaultsSource */

const catalog = AdvancedSettingsCatalog;
const publishedDefaultsAvailable =
  typeof ZenPublishedDefaults !== "undefined" &&
  typeof ZenPublishedDefaultsSource !== "undefined";
const publishedDefaults = publishedDefaultsAvailable
  ? ZenPublishedDefaults
  : Object.freeze({});
const publishedDefaultsSource = publishedDefaultsAvailable
  ? ZenPublishedDefaultsSource
  : Object.freeze({ version: "unavailable" });
const inZen = typeof Services !== "undefined";
const chromeWindow = inZen ? window.browsingContext?.topChromeWindow : null;
const api = chromeWindow?.ZenAdvancedSettings;
const isActive = () => !!api && chromeWindow?.ZenAdvancedSettings === api;
const list = document.getElementById("list");
const detail = document.getElementById("detail");
const title = document.getElementById("detail-title");
const search = document.getElementById("search");
const count = document.getElementById("count");
const statusFilter = document.getElementById("status-filter");
const categoryFilter = document.getElementById("category-filter");
const showMore = document.getElementById("show-more");
const startupStatus = document.getElementById("startup-status");
let selected = null;
let names = [];
let revealed = false;
let observer = null;
let visibleLimit = 200;
let metadataByName = new Map();

const sample = new Map([
  ["browser.ctrlTab.sortByRecentlyUsed", true],
  ["browser.menu.showViewImageInfo", false],
  ["dom.security.https_only_mode", true],
  ["zen.urlbar.behavior", "floating-on-type"],
  ["browser.example.internal", "Private sample value"],
]);
const sampleDefaults = new Map([
  ["browser.ctrlTab.sortByRecentlyUsed", false],
  ["browser.menu.showViewImageInfo", false],
  ["dom.security.https_only_mode", false],
  ["zen.urlbar.behavior", "normal"],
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
  if (!inZen) return (defaults ? sampleDefaults : sample).get(name);
  try {
    const branch = defaults
      ? Services.prefs.getDefaultBranch("")
      : Services.prefs;
    const type = branch.getPrefType(name);
    if (type === Services.prefs.PREF_BOOL) return branch.getBoolPref(name);
    if (type === Services.prefs.PREF_INT) return branch.getIntPref(name);
    if (type === Services.prefs.PREF_STRING) return branch.getStringPref(name);
  } catch {
    // One inaccessible preference must not prevent the rest from rendering.
  }
  return undefined;
}

function format(value) {
  return value === undefined ? "Not available" : JSON.stringify(value);
}

function prefKind(value) {
  if (typeof value === "boolean") return "bool";
  if (Number.isInteger(value)) return "int";
  if (typeof value === "string") return "string";
  return null;
}

function writePref(name, value) {
  const kind = prefKind(value);
  const type = Services.prefs.getPrefType(name);
  const existing =
    type === Services.prefs.PREF_BOOL
      ? "bool"
      : type === Services.prefs.PREF_INT
        ? "int"
        : type === Services.prefs.PREF_STRING
          ? "string"
          : null;
  if (!kind || (existing && existing !== kind)) {
    throw new Error(`Unsupported value type for ${name}`);
  }
  if (kind === "bool") Services.prefs.setBoolPref(name, value);
  else if (kind === "int") Services.prefs.setIntPref(name, value);
  else Services.prefs.setStringPref(name, value);
}

// Why a preference cannot be changed right now, or "" when it can.
function writeBlockedReason(name) {
  if (!inZen) return "Sample data cannot be changed.";
  if (!isActive()) return "Re-enable Advanced Settings to make changes.";
  try {
    if (Services.prefs.prefIsLocked(name)) {
      return "Locked by your browser configuration.";
    }
  } catch {
    return "This preference cannot be checked.";
  }
  return "";
}

// The most recent change, kept in memory only so it can be undone.
let lastChange = null;
let statusMessage = null;
const changeListeners = new Set();

function renderStatus() {
  const bar = document.getElementById("status-bar");
  if (!bar) return;
  bar.hidden = !statusMessage;
  bar.className = `status-bar ${statusMessage?.kind ?? ""}`;
  document.getElementById("status-text").textContent =
    statusMessage?.text ?? "";
  document.getElementById("undo").hidden = !(
    lastChange && statusMessage?.undoable
  );
}

function notifyChanged() {
  collect();
  renderList();
  renderDetail();
  renderStatus();
  for (const listener of changeListeners) listener();
}

// Each change is { name, value } or { name, reset: true }. Changes that cannot
// be made are skipped and reported; the rest are applied and can be undone
// together.
function applyChanges(label, changes) {
  const snapshots = [];
  const failed = [];
  let reason = "";
  for (const change of changes) {
    const blocked = writeBlockedReason(change.name);
    if (blocked) {
      failed.push(change.name);
      reason ||= blocked;
      continue;
    }
    const hadValue = hasProfileValue(change.name);
    const snapshot = {
      name: change.name,
      hadValue,
      value: hadValue ? readPref(change.name) : undefined,
    };
    try {
      if (change.reset) Services.prefs.clearUserPref(change.name);
      else writePref(change.name, change.value);
      snapshots.push(snapshot);
    } catch (error) {
      console.error("[Advanced Settings] Could not change preference", error);
      failed.push(change.name);
      reason ||= "Check the browser configuration.";
    }
  }
  if (snapshots.length) lastChange = { label, snapshots };
  const undoable = snapshots.length > 0;
  statusMessage = failed.length
    ? {
        kind: "error",
        undoable,
        text: `${undoable ? `${label}, but could not change` : "Could not change"} ${failed.length === 1 ? "1 setting" : `${failed.length} settings`}. ${reason}`,
      }
    : { kind: "info", undoable, text: label };
  notifyChanged();
  return { applied: snapshots.length, failed };
}

function undoLastChange() {
  if (!lastChange) return;
  const { label, snapshots } = lastChange;
  lastChange = null;
  let failures = 0;
  for (const snapshot of [...snapshots].reverse()) {
    try {
      if (writeBlockedReason(snapshot.name)) throw new Error("Blocked");
      if (snapshot.hadValue) writePref(snapshot.name, snapshot.value);
      else Services.prefs.clearUserPref(snapshot.name);
    } catch (error) {
      console.error("[Advanced Settings] Could not undo preference", error);
      failures++;
    }
  }
  statusMessage = failures
    ? { kind: "error", text: `Could not undo ${failures} setting(s).` }
    : { kind: "info", text: `Undid: ${label}` };
  notifyChanged();
}

function hasProfileValue(name) {
  if (!inZen) return sample.has(name);
  try {
    return Services.prefs.prefHasUserValue(name);
  } catch {
    return false;
  }
}

function hasInstalledDefault(name) {
  if (!inZen) return sampleDefaults.has(name);
  try {
    return (
      Services.prefs.getDefaultBranch("").getPrefType(name) !==
      Services.prefs.PREF_INVALID
    );
  } catch {
    return false;
  }
}

function matchingFirefoxReference() {
  return inZen && Services.appinfo.platformVersion.split(".")[0] === "162";
}

function installedDefaultDiffers(name, item) {
  if (!item || !Object.hasOwn(item, "firefox162")) return false;
  const installed = readPref(name, true);
  return (
    matchingFirefoxReference() &&
    installed !== undefined &&
    installed !== item.firefox162
  );
}

function isBrowserManaged(name) {
  return /^(identity\.fxaccounts\.|services\.sync\.|services\.settings\.|app\.update\.lastUpdateTime\.|extensions\.webextensions\.ExtensionStorageIDB\.migrated\.|toolkit\.telemetry\.|datareporting\.)/.test(
    name,
  );
}

function inferredCategory(name) {
  if (name.startsWith("zen.")) return "Zen";
  if (/^(privacy\.|security\.|dom\.security\.|permissions\.)/.test(name))
    return "Privacy & security";
  if (/^(network\.|captivedetect\.|doh-rollout\.)/.test(name)) return "Network";
  if (/^(browser\.tabs\.|browser\.sessionstore\.)/.test(name)) return "Tabs";
  if (/^(browser\.urlbar\.|browser\.search\.|keyword\.)/.test(name))
    return "Search & address bar";
  if (/^(browser\.newtab|browser\.startup|browser\.homepage)/.test(name))
    return "Home & new tab";
  if (/^(media\.|gfx\.|layers\.|webgl\.|image\.)/.test(name))
    return "Media & graphics";
  if (/^(extensions\.|xpinstall\.|plugin\.)/.test(name)) return "Extensions";
  if (/^(services\.sync\.|identity\.|signon\.)/.test(name))
    return "Accounts & sync";
  if (/^(devtools\.|javascript\.options\.)/.test(name))
    return "Developer tools";
  if (/^accessibility\./.test(name)) return "Accessibility";
  if (/^(print\.|browser\.download\.)/.test(name)) return "Files & printing";
  if (/^(app\.update\.|services\.|toolkit\.|datareporting\.)/.test(name))
    return "Browser services";
  if (/^browser\./.test(name)) return "Browsing";
  return "Other";
}

function createMetadata(name) {
  const item = Object.hasOwn(catalog, name) ? catalog[name] : null;
  const publishedEntries = Object.hasOwn(publishedDefaults, name)
    ? publishedDefaults[name]
    : [];
  const stored = hasProfileValue(name);
  const hasDefault = hasInstalledDefault(name);
  const current = stored ? readPref(name) : undefined;
  const installedDefault = hasDefault ? readPref(name, true) : undefined;
  const override = stored && hasDefault && current !== installedDefault;
  const matchesDefault = stored && hasDefault && current === installedDefault;
  const profileOnly = stored && !hasDefault;
  const browserManaged = isBrowserManaged(name);
  const defaultDifference = installedDefaultDiffers(name, item);
  const recommended = Boolean(item?.recommendations?.length);
  return {
    name,
    item,
    stored,
    override,
    matchesDefault,
    profileOnly,
    browserManaged,
    defaultDifference,
    recommended,
    publishedEntries,
    published: publishedEntries.length > 0,
    category: item?.category ?? inferredCategory(name),
    categoryVerified: Boolean(item?.category),
    rank: browserManaged
      ? 7
      : override
        ? 0
        : defaultDifference
          ? 1
          : recommended
            ? 2
            : item
              ? 3
              : publishedEntries.length
                ? 4
                : profileOnly
                  ? 5
                  : matchesDefault
                    ? 6
                    : 8,
  };
}

function metadata(name) {
  return metadataByName.get(name) ?? createMetadata(name);
}

function collect() {
  let availableNames = [...sample.keys()];
  if (inZen) {
    try {
      availableNames = Services.prefs.getChildList("");
    } catch {
      startupStatus.hidden = false;
      startupStatus.textContent =
        "Zen did not expose its installed preference list. Showing sourced preferences only.";
      availableNames = [];
    }
  }
  names = [
    ...new Set([
      ...availableNames,
      ...Object.keys(catalog),
      ...Object.keys(publishedDefaults),
    ]),
  ];
  metadataByName = new Map(names.map((name) => [name, createMetadata(name)]));
  names.sort((left, right) => {
    const leftMeta = metadata(left);
    const rightMeta = metadata(right);
    return (
      leftMeta.rank - rightMeta.rank ||
      leftMeta.category.localeCompare(rightMeta.category) ||
      left.localeCompare(right)
    );
  });
  updateCategoryFilter();
  if (selected && !names.includes(selected)) {
    stopObserving();
    selected = null;
    revealed = false;
  }
}

function updateCategoryFilter() {
  const previous = categoryFilter.value || "all";
  const categories = [
    ...new Set(names.map((name) => metadata(name).category)),
  ].sort((left, right) => left.localeCompare(right));
  const all = node("option", "All categories");
  all.value = "all";
  const options = categories.map((category) => {
    const option = node("option", category);
    option.value = category;
    return option;
  });
  categoryFilter.replaceChildren(all, ...options);
  categoryFilter.value = categories.includes(previous) ? previous : "all";
}

function matchesStatus(meta) {
  switch (statusFilter.value) {
    case "highlights":
      return (
        !meta.browserManaged &&
        (meta.override ||
          meta.defaultDifference ||
          meta.recommended ||
          meta.item)
      );
    case "override":
      return meta.override && !meta.browserManaged;
    case "profile":
      return meta.stored && !meta.override && !meta.browserManaged;
    case "default-difference":
      return meta.defaultDifference;
    case "recommended":
      return meta.recommended;
    case "published-zen":
      return meta.published;
    case "documented":
      return Boolean(meta.item);
    case "unknown":
      return !meta.item && !meta.browserManaged;
    case "browser-state":
      return meta.browserManaged;
    default:
      return true;
  }
}

function filteredPreferences() {
  const query = search.value.trim().toLowerCase();
  return names.map(metadata).filter((meta) => {
    const recommendations =
      meta.item?.recommendations?.map(({ source }) => source).join(" ") ?? "";
    const publishedSources = meta.publishedEntries
      .map(({ group, file }) => `${group} ${file}`)
      .join(" ");
    const searchable = `${meta.name} ${meta.item?.title ?? ""} ${meta.item?.description ?? ""} ${meta.category} ${recommendations} ${publishedSources}`;
    return (
      searchable.toLowerCase().includes(query) &&
      matchesStatus(meta) &&
      (categoryFilter.value === "all" || meta.category === categoryFilter.value)
    );
  });
}

function badge(text, className) {
  return node("span", text, `badge ${className}`);
}

function preferenceBadges(meta) {
  const badges = [];
  if (meta.browserManaged) {
    badges.push(badge("Browser state", "state"));
  } else if (meta.override) {
    badges.push(badge("Profile override", "override"));
  } else if (meta.matchesDefault) {
    badges.push(badge("Matches installed browser default", "state"));
  } else if (meta.profileOnly) {
    badges.push(badge("Profile value · origin unknown", "state"));
  }
  if (meta.defaultDifference)
    badges.push(badge("Installed default differs", "changed"));
  if (meta.recommended) badges.push(badge("Recommended", "recommended"));
  if (meta.published)
    badges.push(
      badge(`Published by Zen ${publishedDefaultsSource.version}`, "published"),
    );
  if (!meta.item && !meta.browserManaged)
    badges.push(badge("Unverified", "unverified"));
  return badges;
}

function priorityLabel(meta) {
  if (meta.browserManaged) return "Browser state";
  if (meta.override) return "Profile overrides";
  if (meta.defaultDifference) return "Installed default differs";
  if (meta.recommended) return "Recommended";
  if (meta.item) return "Documented";
  if (meta.published)
    return `Published by Zen ${publishedDefaultsSource.version}`;
  if (meta.profileOnly) return "Other profile values";
  if (meta.matchesDefault) return "Stored values matching defaults";
  return "Other available";
}

function renderList() {
  const matches = filteredPreferences();
  const shown = matches.slice(0, visibleLimit);
  count.textContent = `${matches.length} preferences${matches.length > shown.length ? `; showing ${shown.length}` : ""}.`;
  list.replaceChildren();
  let lastGroup = null;
  for (const meta of shown) {
    const group = `${priorityLabel(meta)} · ${meta.category}`;
    if (group !== lastGroup) {
      list.append(node("h3", group, "category-heading"));
      lastGroup = group;
    }
    const button = node("button", undefined, "pref");
    button.type = "button";
    button.setAttribute("aria-current", String(meta.name === selected));
    button.append(node("strong", meta.item?.title ?? meta.name));
    if (meta.item) button.append(node("span", meta.name, "pref-name"));
    const badges = node("span", undefined, "badges");
    badges.append(...preferenceBadges(meta));
    button.append(badges);
    button.addEventListener("click", () => select(meta.name));
    list.append(button);
  }
  showMore.hidden = shown.length === matches.length;
}

function addField(dl, label, value) {
  dl.append(node("dt", label), node("dd", value));
}

const publishedGroupLabels = Object.freeze({
  firefox: "Firefox override",
  zen: "Zen-specific default",
  privatefox: "Privatefox default (Betterfox-derived)",
  fastfox: "Fastfox default (Betterfox-derived)",
});

function isBuildPlaceholder(value) {
  return typeof value === "string" && /^@.+@$/.test(value);
}

function addPublishedFields(dl, meta, canCompareInstalled) {
  for (const entry of meta.publishedEntries) {
    const source = `${entry.group}/${entry.file}`;
    const label =
      publishedGroupLabels[entry.group] ?? "Published preference default";
    addField(
      dl,
      `Zen ${publishedDefaultsSource.version} ${label} (${source})`,
      isBuildPlaceholder(entry.value)
        ? "Build-dependent value; the published source does not contain one literal default."
        : format(entry.value),
    );
    if (entry.condition) {
      addField(dl, `Build condition (${source})`, String(entry.condition));
    }
    if (entry.locked)
      addField(dl, `Lock state (${source})`, "Published as locked");
  }

  const comparable = meta.publishedEntries.filter(
    ({ value, condition }) => !condition && !isBuildPlaceholder(value),
  );
  if (!meta.publishedEntries.length) return;
  if (!canCompareInstalled) {
    addField(
      dl,
      `Zen ${publishedDefaultsSource.version} comparison`,
      "Reveal current and installed values locally to compare this uncataloged preference.",
    );
  } else if (comparable.length === 1 && hasInstalledDefault(meta.name)) {
    addField(
      dl,
      `Zen ${publishedDefaultsSource.version} comparison`,
      readPref(meta.name, true) === comparable[0].value
        ? "The installed browser default matches this published Zen value."
        : "The installed browser default differs. The installed Zen version, platform, edition, or later source changes may explain this.",
    );
  } else if (comparable.length === 1) {
    addField(
      dl,
      `Zen ${publishedDefaultsSource.version} comparison`,
      "No installed browser default is available for comparison.",
    );
  } else {
    addField(
      dl,
      `Zen ${publishedDefaultsSource.version} comparison`,
      "Not determined because the published value is conditional or build-dependent.",
    );
  }
}

function renderDetail() {
  detail.replaceChildren();
  if (!selected) {
    title.textContent = "Select a preference";
    return;
  }
  const meta = metadata(selected);
  const { item } = meta;
  const family = AdvancedSettingsFamilies.find(({ pattern }) =>
    pattern.test(selected),
  );
  title.textContent = item?.title ?? selected;
  detail.append(node("p", selected, "muted"));
  const badges = node("div", undefined, "badges");
  badges.append(...preferenceBadges(meta));
  detail.append(badges);
  detail.append(
    node(
      "p",
      item?.description ??
        (family
          ? `${family.description} The exact entry has not been individually verified.`
          : meta.published
            ? `Zen publishes this preference in release ${publishedDefaultsSource.version}. No individually verified explanation is available yet.`
            : "No verified explanation is available yet. This may be browser, extension, account, or profile state."),
    ),
  );
  if (!meta.categoryVerified) {
    detail.append(
      node(
        "p",
        `Automatically grouped under ${meta.category}; this category is unverified.`,
        "muted",
      ),
    );
  }
  if (item?.warning) detail.append(node("p", item.warning, "warning"));
  const dl = node("dl");
  if (item) {
    addField(
      dl,
      meta.override
        ? "Current value (profile override)"
        : meta.matchesDefault
          ? "Current value (stored; matches installed browser default)"
          : meta.profileOnly
            ? "Current value (profile; origin unknown)"
            : "Current value",
      format(readPref(selected)),
    );
    addField(
      dl,
      `Installed browser default (Firefox platform ${inZen ? Services.appinfo.platformVersion : "sample"})`,
      format(readPref(selected, true)),
    );
    if (Object.hasOwn(item, "firefox162")) {
      addField(dl, "Firefox 162 release default", format(item.firefox162));
      const currentDefault = readPref(selected, true);
      addField(
        dl,
        "Installed default comparison",
        matchingFirefoxReference() && currentDefault !== undefined
          ? currentDefault === item.firefox162
            ? "Same as the Firefox 162 release reference."
            : "Different from the Firefox 162 release reference; whether Zen, platform, or another build choice caused this is not established."
          : "Not determined: the installed Firefox platform and the Firefox 162 reference do not match, or no installed default is available.",
      );
    } else {
      addField(dl, "Firefox release default", "Not verified");
    }
    for (const recommendation of item.recommendations ?? []) {
      addField(
        dl,
        `${recommendation.source} recommendation`,
        format(recommendation.value),
      );
    }
    if (!item.recommendations?.length) {
      addField(dl, "Curated preset recommendations", "Not verified");
    }
  } else if (revealed) {
    addField(dl, "Current value (unverified)", format(readPref(selected)));
    addField(
      dl,
      "Installed default (unverified)",
      format(readPref(selected, true)),
    );
    addField(dl, "Firefox defaults and recommendations", "Not verified");
  } else {
    addField(dl, "Current and installed default values", "Hidden for privacy");
    addField(dl, "Firefox defaults and recommendations", "Not verified");
  }
  addPublishedFields(dl, meta, Boolean(item) || revealed);
  detail.append(dl);
  if (!item && !revealed) {
    const button = node("button", "Reveal current and default values locally");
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
      const name = selected;
      const button = node("button", `Set to ${!current}`);
      button.type = "button";
      button.addEventListener("click", () => {
        applyChanges(`Changed “${item.title}”`, [
          { name, value: !readPref(name) },
        ]);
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
          applyChanges(`Reset “${item.title}”`, [{ name, reset: true }]);
        });
        detail.append(reset);
      }
    }
  }
}

function stopObserving() {
  if (!observer || !inZen) return;
  try {
    Services.prefs.removeObserver(selected, observer);
  } catch {
    // Selection and rendering must still work if Zen rejects an observer.
  }
  observer = null;
}

function select(name) {
  stopObserving();
  selected = name;
  revealed = false;
  renderList();
  renderDetail();
  if (inZen) {
    observer = {
      observe(_subject, _topic, changed) {
        if (changed === selected) {
          collect();
          renderList();
          renderDetail();
        }
      },
    };
    try {
      Services.prefs.addObserver(selected, observer);
    } catch {
      observer = null;
    }
  }
}

function resetList() {
  visibleLimit = 200;
  renderList();
}

search.addEventListener("input", resetList);
statusFilter.addEventListener("change", resetList);
categoryFilter.addEventListener("change", resetList);
showMore.addEventListener("click", () => {
  visibleLimit += 200;
  renderList();
});
document.getElementById("refresh").addEventListener("click", () => {
  collect();
  resetList();
  renderDetail();
});
document.getElementById("undo").addEventListener("click", undoLastChange);
window.addEventListener("unload", () => {
  stopObserving();
});
document.getElementById("sample-note").hidden = inZen;
if (!publishedDefaultsAvailable) {
  document.getElementById("published-zen-option").hidden = true;
  if (statusFilter.value === "published-zen") statusFilter.value = "highlights";
  startupStatus.hidden = false;
  startupStatus.textContent =
    "The bundled Zen preference snapshot is unavailable. Showing installed and curated preferences.";
}
try {
  collect();
  renderList();
} catch {
  count.textContent = "Preferences could not be loaded.";
  list.replaceChildren(
    node(
      "p",
      "An unexpected browser preference error occurred. Refresh the page after restarting Zen.",
      "warning",
    ),
  );
}
