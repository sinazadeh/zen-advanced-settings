import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";

const catalog = await readFile(
  new URL("../advanced-settings/catalog.js", import.meta.url),
  "utf8",
);
const presets = await readFile(
  new URL("../advanced-settings/presets.js", import.meta.url),
  "utf8",
);
const page = await readFile(
  new URL("../advanced-settings/settings.js", import.meta.url),
  "utf8",
);

function setup() {
  const defaults = new Map([["browser.ctrlTab.sortByRecentlyUsed", false]]);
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
      "refresh",
      "sample-note",
      "preset-file",
      "preset-source",
      "preset-status",
      "clear-presets",
    ].map((id) => [id, makeNode("div")]),
  );
  ids.get("search").value = "";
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
    getChildList: () => [...values.keys()],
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
  vm.runInContext(`${catalog}\n${presets}\n${page}`, context);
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

test("preset parser ignores comments and code, preserves types, and separates Smoothfox choices", () => {
  const parser = vm.runInNewContext(`${presets}\nAdvancedSettingsPresets;`);
  const ordinary = parser.parse(`
    // user_pref("example.ignored", true);
    /*
    user_pref("example.comment", true);
    */
    user_pref("example.bool", true); // an active preference
    user_pref("example.text", "https://example.test/a");
    user_pref("example.integer", -12);
    user_pref("example.bool", false);
    user_pref("example.invalid", dangerous());
    user_pref("example.invalid.name\\n", true);
  `);
  assert.equal(ordinary.values.get("example.bool").get(""), false);
  assert.equal(
    ordinary.values.get("example.text").get(""),
    "https://example.test/a",
  );
  assert.equal(ordinary.values.get("example.integer").get(""), -12);
  assert.equal(ordinary.values.has("example.comment"), false);
  assert.equal(ordinary.ignored, 2);
  const limits = parser.parse(`
    user_pref("example.min", -2147483648);
    user_pref("example.max", 2147483647);
    user_pref("example.large", 2147483648);
    user_pref("example.escaped", "quoted \\"text\\" and \\\\ slash");
  `);
  assert.equal(limits.values.get("example.min").get(""), -2147483648);
  assert.equal(limits.values.get("example.max").get(""), 2147483647);
  assert.equal(
    limits.values.get("example.escaped").get(""),
    'quoted "text" and \\ slash',
  );
  assert.equal(limits.ignored, 1);
  const smooth = parser.parse(
    `
    /*
     * OPTION: FIRST
     */
    user_pref("example.scroll", 10);
    /*
     * OPTION: SECOND
     */
    user_pref("example.scroll", 20);
  `,
    true,
  );
  assert.equal(smooth.values.get("example.scroll").get("FIRST"), 10);
  assert.equal(smooth.values.get("example.scroll").get("SECOND"), 20);
  assert.throws(() => parser.parse("/* unfinished"), /Unterminated/);
});

test("local imports do not execute or write preferences and clearing cancels pending reads", async () => {
  const app = setup();
  const source = app.ids.get("preset-source");
  const input = app.ids.get("preset-file");
  source.value = "Betterfox";
  input.files = [
    {
      size: 100,
      text: async () => `
        globalThis.executed = true;
        user_pref("example.imported", true);
      `,
    },
  ];
  await input.listeners.change();
  app.select("example.imported");
  assert.ok(app.text().includes("Imported Betterfox (unverified)"));
  assert.equal(app.context.executed, undefined);
  assert.deepEqual(app.writes, []);
  app.ids.get("clear-presets").listeners.click();
  assert.equal(app.ids.get("detail-title").textContent, "Select a preference");

  let finish;
  input.files = [
    {
      size: 100,
      text: () => new Promise((resolve) => (finish = resolve)),
    },
  ];
  const pending = input.listeners.change();
  app.ids.get("clear-presets").listeners.click();
  finish('user_pref("example.late", true);');
  await pending;
  assert.equal(
    app.ids.get("preset-status").textContent,
    "Imported presets cleared.",
  );
  assert.deepEqual(app.writes, []);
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
