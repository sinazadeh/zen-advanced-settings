# Advanced Settings for Zen

A Sine mod for exploring preferences in your current Zen profile.

## What it does

- **Settings view (default):** a short list of vetted settings with
  plain-language explanations and a switch or drop-down for each, grouped by
  topic and led by **Performance** (memory and tabs, page loading and graphics,
  network, animations), then privacy, browsing and appearance. Expert settings
  are hidden until you ask for them, settings that do not exist in your Zen
  version (or platform) are not shown, and each shows trade-off notes and a
  details section with the current value, the installed default and sourced
  suggestions.
- **Instant changes with Undo:** toggles and choices apply immediately and the
  last change (or preset) can be undone from the bar at the top. Undo is kept
  in memory only. **Reset** restores a setting to the browser default.
- **Presets:** _Faster browsing_, _Save memory_ and _Stronger privacy_. Each is
  previewed row by row (current value → new value); untick what you do not
  want, then apply. Nothing is applied automatically.
- **Worth a look:** performance suggestions from Betterfox Fastfox that your
  browser does not use yet.
- **All preferences view:** the original explorer for every preference exposed
  by the running browser.
- Lists every preference exposed by the running browser, with profile values
  that differ from installed defaults first. Search and filter by status,
  category, explanation, or recommendation source.
- Starts with a focused Highlights view and keeps recognized account, Sync,
  telemetry, and service bookkeeping in a separate browser-state filter.
- Distinguishes profile overrides from stored values that match the installed
  default. Values without an available default are labeled with unknown origin
  instead of being attributed to the user or Zen.
- Groups documented entries by curated categories and other entries by clearly
  labeled, unverified namespace categories. Some browser-maintained preference
  families have general notes, labeled as not individually verified.
- Shows verified explanations and, where available, Firefox 162 release
  defaults, the installed Zen default, and source-specific recommendations.
- Shows the defaults Zen publishes for release 1.26b, separated into
  Zen-specific preferences, Firefox overrides, and Betterfox-derived
  Privatefox/Fastfox groups. Build-dependent values and conditions remain
  explicit instead of being guessed.
- Shows selected Betterfox, BetterZen, Securefox, Peskyfox, and Smoothfox
  values, pinned to [Betterfox revision 067172a](https://github.com/yokoffing/Betterfox/tree/067172a4b0dc90e78e5b8b94d9abfe6430c6a7be).
  Smoothfox contains alternatives, not a single universal recommendation.
- Allows changes or reset for catalogued preferences only (Boolean switches
  and named choices; values are type-checked and locked preferences are
  refused). Changes are opt-in, apply immediately, can be undone, and affect
  the browser profile.

This is an initial catalog, **not an explanation of every preference**.
Unverified entries are explicitly marked, including two Zen animation
settings whose descriptions are inferred from the preference name. Some
preferences are internal, profile-specific, or owned by extensions and other
mods; arbitrary editing is intentionally unavailable, and presets only change
catalogued preferences after a preview.

## Privacy and safety

The mod queries preferences in the running browser; it does not read or
write `prefs.js` directly, upload data, or save a copy of the profile.
Documented values are shown in the list and detail view. Uncataloged current
and default values are hidden until you reveal them locally. Preference
names can themselves contain personal information. Review consequences
before changing anything: privacy and security changes may break sites.
Browser preferences remain changed if the mod is disabled or removed.

An installed Zen default is not necessarily a Zen-specific modification.
When running in Zen, the installed browser default is read from Zen's default
preference branch rather than inferred from profile values.
Firefox defaults are version-, platform-, and edition-dependent; comparisons
are labeled with their source version. An unavailable or unverified value is
not treated as a recommendation.

## Install

Install with [Sine](https://github.com/CosmoCreeper/Sine), with JavaScript
from unofficial sources enabled, using `sinazadeh/zen-advanced-settings`.
Restart Zen and open the mod's gear, or right-click the sidebar and choose
**Advanced Settings…**.

The sample page opens outside Zen with fictional data and cannot change
preferences. Presets change several catalogued preferences only after you
preview and confirm them; there is no export or automatic remote update.

## Development

The standalone script is `advanced-settings.uc.js`; the UI, catalog, and
sample behavior are under `advanced-settings/` (`quick.js` is the Settings
view, `settings.js` the All preferences view and the shared change/undo code). `context-menu/`,
`context-menu.uc.js`, and `calmer-legacy.css` are inherited references, not
loaded by this mod. The current inherited checks include legacy coverage;
see [AGENTS.md](AGENTS.md) for the development map.

Betterfox source: [user.js](https://github.com/yokoffing/Betterfox/blob/067172a4b0dc90e78e5b8b94d9abfe6430c6a7be/user.js),
[BetterZen](https://github.com/yokoffing/Betterfox/blob/067172a4b0dc90e78e5b8b94d9abfe6430c6a7be/zen/user.js),
[Securefox](https://github.com/yokoffing/Betterfox/blob/067172a4b0dc90e78e5b8b94d9abfe6430c6a7be/Securefox.js),
[Peskyfox](https://github.com/yokoffing/Betterfox/blob/067172a4b0dc90e78e5b8b94d9abfe6430c6a7be/Peskyfox.js),
and [Smoothfox](https://github.com/yokoffing/Betterfox/blob/067172a4b0dc90e78e5b8b94d9abfe6430c6a7be/Smoothfox.js).
Zen defaults come from the public
[`prefs/` directory at release 1.26b](https://github.com/zen-browser/desktop/tree/1.26b/prefs)
(commit `a9b6d24f890de22ec0ea6b547d278431a2c02ed1`). The bundled
snapshot is generated locally with `scripts/build_zen_defaults.mjs`; the
settings page does not fetch it at runtime.
Firefox 162 values come from Mozilla's
[firefox.js](https://github.com/mozilla-firefox/firefox/blob/FIREFOX_162_0_RELEASE/browser/app/profile/firefox.js).
