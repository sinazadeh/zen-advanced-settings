# Advanced Settings for Zen

A Sine mod for exploring preferences in your current Zen profile. It uses
the settings-page format from [Calmer Zen](https://github.com/sinazadeh/calmer-zen),
which credits [oom333/zen-tab-groups](https://github.com/oom333/zen-tab-groups)
for the page's visual format. Calmer Zen originated with
[KiKaraage](https://github.com/KiKaraage/ZenMods); the inherited code retains
its MIT license and credits.
The inherited Calmer Zen files also credit
[Context Menu Icons](https://github.com/Starry-AXQG/Context-Menu-Icons) by
Starry-AXQG for its Fluent and ZenUI icons and related features.

## What it does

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
- Allows confirmed changes or reset for documented Boolean preferences only.
  Changes are opt-in and affect the browser profile.

This is an initial catalog, **not an explanation of every preference**.
Unverified entries are explicitly marked. Some preferences are internal,
profile-specific, or owned by extensions and other mods; arbitrary editing
and bulk application of presets are intentionally unavailable.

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
preferences. No bulk preference changes, export, or automatic remote updates
are used.

## Development

The standalone script is `advanced-settings.uc.js`; the UI, catalog, and
sample behavior are under `advanced-settings/`. `context-menu/`,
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
