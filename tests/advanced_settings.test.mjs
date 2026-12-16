import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";

const catalog = await readFile(
  new URL("../advanced-settings/catalog.js", import.meta.url),
  "utf8",
);
const zenDefaults = await readFile(
  new URL("../advanced-settings/zen-defaults.js", import.meta.url),
  "utf8",
);
const page = await readFile(
  new URL("../advanced-settings/settings.js", import.meta.url),
  "utf8",
);
const quick = await readFile(
  new URL("../advanced-settings/quick.js", import.meta.url),
  "utf8",
);

function setup({
  includePublished = true,
  unreadable = null,
  zen = true,
} = {}) {
  const defaults = new Map([
    ["browser.ctrlTab.sortByRecentlyUsed", false],
    ["browser.menu.showViewImageInfo", false],
    ["accessibility.typeaheadfind", true],
    ["browser.tabs.unloadOnLowMemory", true],
    ["browser.tabs.min_inactive_duration_before_unload", 600000],
    ["browser.sessionstore.max_tabs_undo", 25],
    ["gfx.content.skia-font-cache-size", 5],
    ["media.cache_readahead_limit", 60],
    ["network.dnsCacheExpiration", 60],
    ["image.mem.decode_bytes_at_a_time", 16384],
    ["dom.security.https_only_mode", false],
    ["browser.contentblocking.category", "standard"],
    ["privacy.globalprivacycontrol.enabled", false],
    ["browser.newtabpage.activity-stream.showSponsored", true],
    ["network.prefetch-next", true],
    ["network.dns.disablePrefetch", false],
    ["browser.newtab.preload", true],
    ["dom.ipc.processPriorityManager.backgroundUsesEcoQoS", true],
  ]);
  const values = new Map([
    ["browser.ctrlTab.sortByRecentlyUsed", true],
    ["browser.menu.showViewImageInfo", false],
    ["example.private", "<private value>"],
    ["services.settings.main.example.last_check", 123],
  ]);
  const locked = new Set();
  const writes = [];
  const callbacks = new Map();
  const api = {};
  const chromeWindow = { ZenAdvancedSettings: api };
  const makeNode = (tag) => ({
    tag,
    children: [],
    textContent: "",
    hidden: false,
    attributes: {},
    listeners: {},
    append(...children) {
      this.children.push(...children);
    },
    replaceChildren(...children) {
      this.children = children;
    },
    setAttribute(name, value) {
      this.attributes[name] = value;
    },
    addEventListener(name, callback) {
      this.listeners[name] = callback;
    },
  });
  const ids = new Map(
    [
      "list",
      "detail",
      "detail-title",
      "search",
      "count",
      "status-filter",
      "category-filter",
      "show-more",
      "published-zen-option",
      "startup-status",
      "refresh",
      "sample-note",
      "status-bar",
      "status-text",
      "undo",
      "quick-view",
      "all-view",
      "tab-settings",
      "tab-all",
      "quick-search",
      "show-expert",
      "reset-all",
      "suggestions",
      "suggestion-list",
      "preset-list",
      "preset-preview",
      "quick-sections",
      "quick-empty",
      "search-all",
    ].map((id) => [id, makeNode("div")]),
  );
  ids.get("search").value = "";
  ids.get("status-filter").value = "highlights";
  ids.get("category-filter").value = "all";
  ids.get("quick-search").value = "";
  ids.get("show-expert").checked = false;
  const type = (map, name) =>
    !map.has(name)
      ? 0
      : typeof map.get(name) === "boolean"
        ? 128
        : typeof map.get(name) === "number"
          ? 64
          : 32;
  const readValue = (map, name) => {
    if (name === unreadable) throw new Error("preference unavailable");
    return map.get(name);
  };
  const branch = (map) => ({
    getPrefType: (name) => type(map, name),
    getBoolPref: (name) => readValue(map, name),
    getStringPref: (name) => readValue(map, name),
    getIntPref: (name) => readValue(map, name),
  });
  const write = (name, value) => {
    writes.push([name, value]);
    values.set(name, value);
    callbacks.get(name)?.observe(null, null, name);
  };
  const prefs = {
    getPrefType: (name) => type(values.has(name) ? values : defaults, name),
    getBoolPref: (name) =>
      readValue(values.has(name) ? values : defaults, name),
    getStringPref: (name) =>
      readValue(values.has(name) ? values : defaults, name),
    getIntPref: (name) => readValue(values.has(name) ? values : defaults, name),
    PREF_INVALID: 0,
    PREF_BOOL: 128,
    PREF_INT: 64,
    PREF_STRING: 32,
    getChildList: () => [...new Set([...defaults.keys(), ...values.keys()])],
    prefHasUserValue: (name) => values.has(name),
    prefIsLocked: (name) => locked.has(name),
    getDefaultBranch: () => branch(defaults),
    addObserver: (name, observer) => callbacks.set(name, observer),
    removeObserver: (name) => callbacks.delete(name),
    setBoolPref: write,
    setIntPref: write,
    setStringPref: write,
    clearUserPref(name) {
      writes.push([name, "reset"]);
      values.delete(name);
      callbacks.get(name)?.observe(null, null, name);
    },
  };
  const context = vm.createContext({
    ...(zen
      ? {
          Services: {
            prefs,
            appinfo: { platformVersion: "162.0", OS: "Linux" },
          },
        }
      : {}),
    window: {
      browsingContext: { topChromeWindow: chromeWindow },
      addEventListener() {},
    },
    document: {
      getElementById: (id) => ids.get(id),
      createElement: makeNode,
      querySelectorAll: () => [],
    },
    setTimeout: () => 1,
    clearTimeout() {},
    console,
  });
  vm.runInContext(
    `${catalog}\n${includePublished ? zenDefaults : ""}\n${page}\n${quick}`,
    context,
  );
  const text = (element) =>
    [
      element.textContent,
      ...element.children.flatMap((child) => text(child)),
    ].filter(Boolean);
  const find = (element, predicate) => [
    ...(predicate(element) ? [element] : []),
    ...element.children.flatMap((child) => find(child, predicate)),
  ];
  const buttons = () =>
    ids.get("detail").children.filter((child) => child.tag === "button");
  return {
    values,
    writes,
    locked,
    chromeWindow,
    context,
    ids,
    buttons,
    text: () => text(ids.get("detail")),
    listText: () => text(ids.get("list")),
    settingsText: () => text(ids.get("quick-sections")),
    control: (name) =>
      find(
        ids.get("quick-sections"),
        (element) =>
          element.id === `setting-${name.replace(/[^a-z0-9]+/gi, "-")}`,
      )[0],
    findButton: (root, label) =>
      find(
        ids.get(root),
        (element) => element.tag === "button" && element.textContent === label,
      )[0],
    previewRows: () =>
      find(ids.get("preset-preview"), (element) => element.tag === "label"),
    select: (name) =>
      vm.runInContext(`select(${JSON.stringify(name)})`, context),
    refreshDetail: () => vm.runInContext("renderDetail()", context),
    find,
  };
}

test("unknown preference values stay hidden until explicitly revealed", () => {
  const app = setup();
  assert.deepEqual(app.writes, []);
  app.select("example.private");
  assert.ok(app.text().includes("Hidden for privacy"));
  assert.ok(!app.text().some((text) => text.includes("<private value>")));
  app.buttons()[0].listeners.click();
  assert.ok(app.text().some((text) => text.includes("<private value>")));
  assert.deepEqual(app.writes, []);
  app.select("services.settings.main.example.last_check");
  assert.ok(app.text().some((text) => text.includes("Remote Settings")));
  assert.ok(
    app.text().some((text) => text.includes("not been individually verified")),
  );
  assert.ok(app.text().includes("Hidden for privacy"));
});

test("preferences distinguish overrides, matching defaults, and browser state", () => {
  const app = setup();
  const listText = app.listText();
  assert.ok(listText.includes("Profile override"));
  assert.ok(listText.includes("Matches installed browser default"));
  assert.ok(listText.some((text) => text.includes("Browsing")));
  assert.ok(listText.includes("Recommended"));
  assert.ok(listText.includes("Installed default differs"));
  assert.ok(!listText.includes("services.settings.main.example.last_check"));
  assert.match(
    app.ids.get("list").children[0].textContent,
    /^Profile overrides/,
  );

  app.ids.get("status-filter").value = "profile";
  app.ids.get("status-filter").listeners.change();
  assert.ok(app.listText().includes("Matches installed browser default"));
  assert.ok(app.listText().includes("Profile value · origin unknown"));

  app.ids.get("status-filter").value = "browser-state";
  app.ids.get("status-filter").listeners.change();
  assert.ok(app.listText().includes("Browser state"));
  assert.ok(
    app.listText().includes("services.settings.main.example.last_check"),
  );

  app.ids.get("status-filter").value = "documented";
  app.ids.get("status-filter").listeners.change();
  assert.ok(!app.listText().includes("example.private"));
  assert.ok(app.listText().includes("Ctrl+Tab order"));
});

test("selection still renders when Zen rejects a preference observer", () => {
  const app = setup();
  app.context.Services.prefs.addObserver = () => {
    throw new Error("observer unavailable");
  };
  app.select("example.private");
  assert.equal(app.ids.get("detail-title").textContent, "example.private");
  assert.ok(app.text().includes("Hidden for privacy"));
});

test("startup survives inaccessible preferences and a missing Zen snapshot", () => {
  const unreadable = setup({ unreadable: "example.private" });
  assert.match(unreadable.ids.get("count").textContent, /preferences/);
  assert.ok(unreadable.listText().length > 0);
  unreadable.select("example.private");
  unreadable.buttons()[0].listeners.click();
  assert.ok(unreadable.text().includes("Not available"));

  const withoutSnapshot = setup({ includePublished: false });
  assert.match(withoutSnapshot.ids.get("count").textContent, /preferences/);
  assert.ok(withoutSnapshot.listText().includes("Ctrl+Tab order"));
  assert.equal(withoutSnapshot.ids.get("published-zen-option").hidden, true);
  assert.match(
    withoutSnapshot.ids.get("startup-status").textContent,
    /snapshot is unavailable/,
  );
});

test("published Zen defaults are pinned, filterable, and shown separately", () => {
  const source = vm.runInNewContext(
    `${zenDefaults}\n({ defaults: ZenPublishedDefaults, source: ZenPublishedDefaultsSource });`,
  );
  assert.equal(source.source.version, "1.26b");
  assert.equal(
    source.source.commit,
    "a9b6d24f890de22ec0ea6b547d278431a2c02ed1",
  );
  assert.equal(source.defaults["browser.startup.page"][0].value, 3);

  const app = setup();
  app.ids.get("status-filter").value = "published-zen";
  app.ids.get("status-filter").listeners.change();
  assert.match(app.ids.get("count").textContent, /^341 preferences/);
  assert.ok(app.listText().includes("Published by Zen 1.26b"));

  app.select("browser.startup.page");
  assert.ok(app.text().some((text) => text.includes("Firefox override")));
  assert.ok(app.text().includes("3"));
  assert.ok(app.text().includes("Hidden for privacy"));
});

test("documented Boolean changes apply at once, can be undone, and respect locks", () => {
  const app = setup();
  const name = "browser.ctrlTab.sortByRecentlyUsed";
  app.select(name);
  app.buttons()[0].listeners.click();
  assert.deepEqual(app.writes, [[name, false]]);
  assert.equal(app.ids.get("undo").hidden, false);
  assert.match(app.ids.get("status-text").textContent, /Changed/);

  app.ids.get("undo").listeners.click();
  assert.deepEqual(app.writes.at(-1), [name, true]);
  assert.equal(app.values.get(name), true);
  assert.equal(app.ids.get("undo").hidden, true);

  app.buttons()[1].listeners.click();
  assert.deepEqual(app.writes.at(-1), [name, "reset"]);
  assert.equal(app.values.has(name), false);
  app.ids.get("undo").listeners.click();
  assert.equal(app.values.get(name), true);

  const writeCount = app.writes.length;
  const staleButton = app.buttons()[0];
  const activeApi = app.chromeWindow.ZenAdvancedSettings;
  app.chromeWindow.ZenAdvancedSettings = undefined;
  staleButton.listeners.click();
  assert.equal(app.writes.length, writeCount);
  assert.match(app.ids.get("status-text").textContent, /Could not change/);
  app.refreshDetail();
  assert.ok(app.text().some((text) => text.includes("Re-enable")));
  app.chromeWindow.ZenAdvancedSettings = activeApi;
  app.locked.add(name);
  app.refreshDetail();
  assert.equal(app.buttons().length, 0);
  assert.ok(app.text().some((text) => text.includes("Locked")));
});

test("the Settings view lists performance first and hides expert and unavailable settings", () => {
  const app = setup();
  const text = app.settingsText();
  assert.equal(text.indexOf("Performance"), 0);
  assert.ok(text.indexOf("Performance") < text.indexOf("Privacy and security"));
  assert.ok(text.includes("Unload idle tabs when memory is low"));
  assert.ok(text.includes("Font cache size"));
  assert.ok(!text.includes("Canvas graphics cache size"));
  assert.ok(!text.includes("Compact mode at startup"));
  assert.ok(!text.includes("Efficiency mode for background tabs"));
  assert.deepEqual(app.writes, []);

  app.ids.get("show-expert").checked = true;
  app.ids.get("show-expert").listeners.change();
  assert.ok(app.settingsText().includes("Preload the New Tab page"));
  assert.ok(
    !app.settingsText().includes("Efficiency mode for background tabs"),
  );

  app.ids.get("show-expert").checked = false;
  app.ids.get("quick-search").value = "preload";
  app.ids.get("quick-search").listeners.input();
  assert.ok(app.settingsText().includes("Preload the New Tab page"));
  assert.ok(!app.settingsText().includes("Font cache size"));
  app.ids.get("quick-search").value = "zzzz";
  app.ids.get("quick-search").listeners.input();
  assert.equal(app.ids.get("quick-empty").hidden, false);
});

test("Settings controls write typed values, reset, and undo", () => {
  const app = setup();
  const toggle = app.control("browser.tabs.unloadOnLowMemory");
  toggle.checked = false;
  toggle.listeners.change();
  assert.deepEqual(app.writes, [["browser.tabs.unloadOnLowMemory", false]]);
  assert.ok(app.settingsText().includes("Changed"));

  const choice = app.control("gfx.content.skia-font-cache-size");
  assert.equal(choice.value, "default");
  choice.value = "0";
  choice.listeners.change();
  assert.deepEqual(app.writes.at(-1), ["gfx.content.skia-font-cache-size", 20]);
  assert.equal(app.control("gfx.content.skia-font-cache-size").value, "0");

  app.ids.get("undo").listeners.click();
  assert.equal(app.values.has("gfx.content.skia-font-cache-size"), false);
  assert.equal(
    app.control("gfx.content.skia-font-cache-size").value,
    "default",
  );

  app.values.set("gfx.content.skia-font-cache-size", 7);
  app.ids.get("show-expert").listeners.change();
  assert.equal(app.control("gfx.content.skia-font-cache-size").value, "custom");
  app.control("gfx.content.skia-font-cache-size").value = "default";
  app.control("gfx.content.skia-font-cache-size").listeners.change();
  assert.equal(app.values.has("gfx.content.skia-font-cache-size"), false);

  app.ids.get("reset-all").listeners.click();
  assert.equal(app.values.has("browser.tabs.unloadOnLowMemory"), false);
  assert.equal(app.values.has("browser.ctrlTab.sortByRecentlyUsed"), false);
  assert.match(app.ids.get("status-text").textContent, /Reset 2 settings/);
});

test("a value of the wrong type is refused instead of replacing a preference", () => {
  const app = setup();
  vm.runInContext(
    `applyChanges("Wrong type", [{ name: "network.dnsCacheExpiration", value: "soon" }])`,
    app.context,
  );
  assert.deepEqual(app.writes, []);
  assert.match(app.ids.get("status-text").textContent, /Could not change/);
  assert.equal(app.ids.get("undo").hidden, true);
});

test("presets preview first, apply only selected changes, and undo together", () => {
  const app = setup();
  app.findButton("preset-list", "Preview changes").listeners.click();
  assert.equal(app.ids.get("preset-preview").hidden, false);
  assert.deepEqual(app.writes, []);
  const rows = app.previewRows();
  assert.ok(rows.length >= 3);
  assert.ok(
    app.find(
      app.ids.get("preset-preview"),
      (element) =>
        element.textContent === "5 MB (browser default) → 20 MB" ||
        element.textContent === "1 minute (browser default) → 1 hour",
    ).length === 3,
  );
  assert.ok(
    app.find(
      app.control("gfx.content.skia-font-cache-size"),
      (element) => element.textContent === "Browser default (5 MB)",
    ).length === 1,
  );
  const skip = rows[0].children[0];
  skip.checked = false;
  skip.listeners.change();
  const apply = app.findButton("preset-preview", "Apply 3 selected");
  apply.listeners.click();
  assert.equal(app.writes.length, 3);
  assert.ok(
    !app.writes.some(([name]) => name === "gfx.content.skia-font-cache-size"),
  );
  assert.equal(app.ids.get("preset-preview").hidden, true);
  app.ids.get("undo").listeners.click();
  assert.equal(app.values.has("media.cache_readahead_limit"), false);
  assert.equal(app.values.has("network.dnsCacheExpiration"), false);
});

test("suggestions offer unmet performance recommendations, with units", () => {
  const app = setup();
  assert.equal(app.ids.get("suggestions").hidden, false);
  const suggestionText = () =>
    app.find(app.ids.get("suggestion-list"), (element) => element.tag === "p");
  assert.ok(
    suggestionText().some((element) =>
      element.textContent.includes("Now: 10 minutes (browser default)"),
    ),
  );
  const apply = app.find(
    app.ids.get("suggestion-list"),
    (element) => element.tag === "button" && element.textContent === "Apply",
  )[0];
  apply.listeners.click();
  assert.equal(app.writes.length, 1);

  // 60 seconds is not 60 minutes, but a value that already matches the
  // suggestion, whoever set it, is not suggested again.
  const names = () =>
    app
      .find(
        app.ids.get("suggestion-list"),
        (element) => element.tag === "strong",
      )
      .map((element) => element.textContent);
  app.values.set("media.cache_readahead_limit", 3600);
  app.ids.get("show-expert").listeners.change();
  assert.ok(!names().includes("Video buffering ahead"));
  app.values.delete("media.cache_readahead_limit");
  app.ids.get("show-expert").listeners.change();
  assert.ok(names().includes("Video buffering ahead"));
});

test("a partly failed batch keeps Undo for what changed and reset-all skips locked settings", () => {
  const app = setup();
  app.locked.add("browser.ctrlTab.sortByRecentlyUsed");
  app.control("browser.tabs.unloadOnLowMemory").checked = false;
  app.control("browser.tabs.unloadOnLowMemory").listeners.change();
  assert.match(
    app.ids.get("reset-all").textContent,
    /^Reset 1 changed setting to defaults$/,
  );
  app.ids.get("reset-all").listeners.click();
  assert.equal(app.values.get("browser.ctrlTab.sortByRecentlyUsed"), true);
  assert.equal(app.values.has("browser.tabs.unloadOnLowMemory"), false);

  vm.runInContext(
    `applyChanges("Mixed", [
      { name: "browser.tabs.unloadOnLowMemory", value: false },
      { name: "browser.ctrlTab.sortByRecentlyUsed", value: false },
    ])`,
    app.context,
  );
  assert.equal(app.values.get("browser.tabs.unloadOnLowMemory"), false);
  assert.match(app.ids.get("status-text").textContent, /could not change 1/);
  assert.equal(app.ids.get("undo").hidden, false);
  app.ids.get("undo").listeners.click();
  assert.equal(app.values.has("browser.tabs.unloadOnLowMemory"), false);
});

test("sample mode shows disabled controls and never writes", () => {
  const app = setup({ zen: false });
  assert.ok(app.settingsText().includes("Font cache size"));
  assert.equal(app.control("gfx.content.skia-font-cache-size").disabled, true);
  assert.equal(app.ids.get("reset-all").disabled, true);
  assert.deepEqual(app.writes, []);
});

test("catalog controls, sections and presets are consistent", () => {
  const data = vm.runInNewContext(
    `${catalog}\n({ catalog: AdvancedSettingsCatalog, sections: AdvancedSettingsSections, presets: AdvancedSettingsPresets });`,
  );
  const sections = new Set(data.sections.map(({ id }) => id));
  const kinds = (value) => (typeof value === "boolean" ? "bool" : typeof value);
  for (const [name, item] of Object.entries(data.catalog)) {
    assert.ok(item.title && item.description && item.category, name);
    if (!item.control) continue;
    assert.ok(sections.has(item.section), name);
    assert.ok(item.group, name);
    assert.ok(["essential", "common", "expert"].includes(item.tier), name);
    assert.ok(
      ["safe", "tradeoff", "may-break-sites"].includes(item.risk),
      name,
    );
    if (item.risk !== "safe") {
      assert.ok(item.warning || item.recommendations, name);
    }
    if (item.control.type === "toggle") {
      for (const { value } of item.recommendations ?? []) {
        assert.equal(typeof value, "boolean", name);
      }
      continue;
    }
    assert.equal(item.control.type, "choice", name);
    const options = item.control.options;
    assert.ok(options.length > 0, name);
    assert.equal(
      new Set(options.map(({ value }) => value)).size,
      options.length,
    );
    if (item.control.unit) {
      assert.ok(
        options.every(({ label, value }) => !label && Number.isFinite(value)),
        name,
      );
    } else {
      assert.equal(
        new Set(options.map(({ label }) => label)).size,
        options.length,
      );
      assert.ok(
        options.every(({ label }) => label),
        name,
      );
    }
    assert.equal(
      new Set(options.map(({ value }) => kinds(value))).size,
      1,
      name,
    );
    for (const { value } of item.recommendations ?? []) {
      assert.ok(
        options.some((option) => option.value === value),
        name,
      );
    }
  }
  const title = (name) => data.catalog[name].title;
  assert.equal(
    new Set(Object.keys(data.catalog).map(title)).size,
    Object.keys(data.catalog).length,
  );
  const performance = Object.values(data.catalog).filter(
    (item) => item.section === "performance",
  );
  assert.ok(performance.length >= 10);
  for (const preset of data.presets) {
    for (const [name, value] of Object.entries(preset.values)) {
      const item = data.catalog[name];
      assert.ok(item?.control, `${preset.id}: ${name}`);
      if (item.control.type === "toggle") {
        assert.equal(typeof value, "boolean", name);
      } else {
        assert.ok(
          item.control.options.some((option) => option.value === value),
          `${preset.id}: ${name}`,
        );
      }
    }
  }
});
