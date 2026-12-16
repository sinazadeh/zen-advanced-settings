"use strict";

/* exported AdvancedSettingsPresets */

const AdvancedSettingsPresets = (() => {
  const entry =
    /^\s*user_pref\s*\(\s*("(?:\\.|[^"\\])*")\s*,\s*("(?:\\.|[^"\\])*"|true|false|-?(?:0|[1-9]\d*))\s*\)\s*;\s*$/;

  function parse(text, smoothfox = false) {
    let inBlock = false;
    let option = "";
    let ignored = 0;
    const values = new Map();
    for (const original of text.split(/\r?\n/)) {
      if (smoothfox && inBlock) {
        const heading = /^\s*\*\s*OPTION:\s*(.*?)\s*\*?\s*$/.exec(original);
        if (heading) option = heading[1].trim();
      }
      let line = "";
      let string = false;
      let escape = false;
      for (let i = 0; i < original.length; i++) {
        const char = original[i];
        const next = original[i + 1];
        if (inBlock) {
          if (char === "*" && next === "/") {
            inBlock = false;
            i++;
          }
        } else if (string) {
          line += char;
          if (escape) escape = false;
          else if (char === "\\") escape = true;
          else if (char === '"') string = false;
        } else if (char === '"') {
          line += char;
          string = true;
        } else if (char === "/" && next === "/") {
          break;
        } else if (char === "/" && next === "*") {
          inBlock = true;
          i++;
        } else {
          line += char;
        }
      }
      if (!/^\s*user_pref\b/.test(line)) continue;
      const match = entry.exec(line);
      if (!match || (smoothfox && !option)) {
        ignored++;
        continue;
      }
      try {
        const name = JSON.parse(match[1]);
        const value = JSON.parse(match[2]);
        if (
          !/^[A-Za-z0-9._-]{1,512}$/.test(name) ||
          (typeof value === "number" &&
            (!Number.isSafeInteger(value) ||
              value < -2147483648 ||
              value > 2147483647))
        ) {
          ignored++;
          continue;
        }
        const choices = values.get(name) ?? new Map();
        choices.set(option, value);
        values.set(name, choices);
      } catch {
        ignored++;
      }
    }
    if (inBlock) throw new Error("Unterminated block comment");
    return { values, ignored };
  }

  return Object.freeze({ parse });
})();
