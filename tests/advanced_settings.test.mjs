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

function setup({ includePublished = true, unreadable = null } = {}) {
  const defaults = new Map([
    ["browser.ctrlTab.sortByRecentlyUsed", false],
    ["browser.menu.showViewImageInfo", false],
    ["accessibility.typeaheadfind", true],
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
  let confirmed = false;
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
    ].map((id) => [id, makeNode("div")]),
  );
  ids.get("search").value = "";
  ids.get("status-filter").value = "highlights";
  ids.get("category-filter").value = "all";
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
    setBoolPref(name, value) {
      writes.push([name, value]);
      values.set(name, value);
      callbacks.get(name)?.observe(null, null, name);
    },
    clearUserPref(name) {
      writes.push([name, "reset"]);
      values.delete(name);
      callbacks.get(name)?.observe(null, null, name);
    },
  };
  const context = vm.createContext({
    Services: { prefs, appinfo: { platformVersion: "162.0" } },
    window: {
      browsingContext: { topChromeWindow: chromeWindow },
      confirm: () => confirmed,
      addEventListener() {},
    },
    document: {
      getElementById: (id) => ids.get(id),
      createElement: makeNode,
      querySelectorAll: () => [],
    },
    console,
  });
  vm.runInContext(
    `${catalog}\n${includePublished ? zenDefaults : ""}\n${page}`,
    context,
  );
  const text = (element) =>
    [
      element.textContent,
      ...element.children.flatMap((child) => text(child)),
    ].filter(Boolean);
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
    select: (name) =>
      vm.runInContext(`select(${JSON.stringify(name)})`, context),
    refreshDetail: () => vm.runInContext("renderDetail()", context),
    confirm: (value) => {
      confirmed = value;
    },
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

test("documented Boolean writes require confirmation and an active unlocked mod", () => {
  const app = setup();
  app.select("browser.ctrlTab.sortByRecentlyUsed");
  app.buttons()[0].listeners.click();
  assert.deepEqual(app.writes, []);
  app.confirm(true);
  app.buttons()[0].listeners.click();
  assert.deepEqual(app.writes, [["browser.ctrlTab.sortByRecentlyUsed", false]]);
  app.buttons()[1].listeners.click();
  assert.deepEqual(app.writes.at(-1), [
    "browser.ctrlTab.sortByRecentlyUsed",
    "reset",
  ]);
  assert.equal(app.values.has("browser.ctrlTab.sortByRecentlyUsed"), false);
  const staleButton = app.buttons()[0];
  const activeApi = app.chromeWindow.ZenAdvancedSettings;
  app.chromeWindow.ZenAdvancedSettings = undefined;
  staleButton.listeners.click();
  assert.equal(app.writes.length, 2);
  assert.ok(app.text().some((text) => text.includes("Re-enable")));
  app.chromeWindow.ZenAdvancedSettings = activeApi;
  app.locked.add("browser.ctrlTab.sortByRecentlyUsed");
  app.refreshDetail();
  assert.equal(app.buttons().length, 0);
  assert.ok(app.text().some((text) => text.includes("Locked")));
});
