import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";

const catalog = await readFile(
  new URL("../advanced-settings/catalog.js", import.meta.url),
  "utf8",
);
const page = await readFile(
  new URL("../advanced-settings/settings.js", import.meta.url),
  "utf8",
);

function setup() {
  const defaults = new Map([
    ["browser.ctrlTab.sortByRecentlyUsed", false],
    ["accessibility.typeaheadfind", true],
  ]);
  const values = new Map([
    ["browser.ctrlTab.sortByRecentlyUsed", true],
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
      "refresh",
      "sample-note",
    ].map((id) => [id, makeNode("div")]),
  );
  ids.get("search").value = "";
  ids.get("status-filter").value = "all";
  ids.get("category-filter").value = "all";
  const type = (map, name) =>
    !map.has(name)
      ? 0
      : typeof map.get(name) === "boolean"
        ? 128
        : typeof map.get(name) === "number"
          ? 64
          : 32;
  const branch = (map) => ({
    getPrefType: (name) => type(map, name),
    getBoolPref: (name) => map.get(name),
    getStringPref: (name) => map.get(name),
    getIntPref: (name) => map.get(name),
  });
  const prefs = {
    getPrefType: (name) => type(values.has(name) ? values : defaults, name),
    getBoolPref: (name) =>
      values.has(name) ? values.get(name) : defaults.get(name),
    getStringPref: (name) =>
      values.has(name) ? values.get(name) : defaults.get(name),
    getIntPref: (name) =>
      values.has(name) ? values.get(name) : defaults.get(name),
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
  vm.runInContext(`${catalog}\n${page}`, context);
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

test("available preferences are categorized and user values are prioritized", () => {
  const app = setup();
  const listText = app.listText();
  assert.ok(listText.includes("User-set"));
  assert.ok(listText.some((text) => text.includes("Browsing")));
  assert.ok(listText.some((text) => text.includes("Browser services")));
  assert.ok(listText.includes("Recommended"));
  assert.ok(listText.includes("Installed default differs"));
  assert.match(app.ids.get("list").children[0].textContent, /^User-set/);
  assert.match(
    app.ids.get("count").textContent,
    /User-set preferences are listed first/,
  );

  app.ids.get("status-filter").value = "documented";
  app.ids.get("status-filter").listeners.change();
  assert.ok(!app.listText().includes("example.private"));
  assert.ok(app.listText().includes("Ctrl+Tab order"));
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
