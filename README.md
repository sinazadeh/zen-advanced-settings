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

- Lists preferences with user values and a small catalog of documented
  preferences; search by name or explanation. Some browser-maintained
  preference families have general notes, labeled as not individually verified.
- Shows verified explanations and, where available, Firefox 162 release
  defaults, the installed Zen default, and source-specific recommendations.
- Shows selected Betterfox, BetterZen, Securefox, Peskyfox, and Smoothfox
  values, pinned to [Betterfox revision 067172a](https://github.com/yokoffing/Betterfox/tree/067172a4b0dc90e78e5b8b94d9abfe6430c6a7be).
  Smoothfox contains alternatives, not a single universal recommendation.
- Optionally compares more preferences from locally selected preset files.
  Imports remain in memory, are never executed, and do not change preferences.
- Allows confirmed changes or reset for documented Boolean preferences only.
  Changes are opt-in and affect the browser profile.

This is an initial catalog, **not an explanation of every preference**.
Unverified entries are explicitly marked. Some preferences are internal,
profile-specific, or owned by extensions and other mods; arbitrary editing
and bulk application of presets are intentionally unavailable.

## Privacy and safety

The mod queries preferences in the running browser; it does not read or
write `prefs.js` directly, upload data, or save a copy of the profile.
Uncataloged values are hidden until you reveal them locally. Preference
names can themselves contain personal information. Review consequences
before changing anything: privacy and security changes may break sites.
Browser preferences remain changed if the mod is disabled or removed.

An installed Zen default is not necessarily a Zen-specific modification.
Firefox defaults are version-, platform-, and edition-dependent; comparisons
are labeled with their source version. An unavailable or unverified value is
not treated as a recommendation.

### Compare additional presets

Download a preset from the source links below, select its source in
**Compare a local preset**, and choose the file. The source name and version
are based on your selection and are not independently verified. Imports are
cleared when the page closes. Only active `user_pref` calls containing a
Boolean, 32-bit integer, or JSON-compatible string literal are read;
unsupported lines beginning with `user_pref` are counted and skipped. Smoothfox
option headings keep alternative configurations separate. No preset is
applied automatically.

## Install

Install with [Sine](https://github.com/CosmoCreeper/Sine), with JavaScript
from unofficial sources enabled, using `sinazadeh/zen-advanced-settings`.
Restart Zen and open the mod's gear, or right-click the sidebar and choose
**Advanced Settings…**. This initial version is under development.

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
Firefox 162 values come from Mozilla's
[firefox.js](https://github.com/mozilla-firefox/firefox/blob/FIREFOX_162_0_RELEASE/browser/app/profile/firefox.js).
