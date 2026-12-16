# Changelog

## [Unreleased]

## [0.3.2] - 2026-12-16

### Changed

- Show units with every value in the Settings view (for example "1 minute (browser default) → 1 hour" instead of "60 → 1 hour"), including drop-down options, details and suggestions.

## [0.3.1] - 2026-12-16

### Changed

- Show the exact installed default (for example "5 (browser default)") in
  preset previews and drop-downs instead of the words "Browser default".

## [0.3.0] - 2026-12-16

### Added

- Add a Settings view as the default page: a short, plain-language list of
  catalogued settings with switches and drop-downs, led by Performance, with
  expert settings hidden until requested and unavailable settings omitted.
- Add about a dozen performance settings from Betterfox Fastfox (tab
  unloading, closed-tab history, font and canvas caches, video buffering,
  image decoding, DNS caching, connection limits) and two Zen animation
  toggles whose descriptions are marked as unverified.
- Add previewed presets (Faster browsing, Save memory, Stronger privacy) and a
  Worth a look list of unmet performance suggestions.
- Add Undo for the last change or preset, kept in memory only.

### Changed

- Apply changes immediately instead of asking for confirmation each time;
  values are type-checked, and Boolean and named-choice preferences are
  supported for catalogued entries. The previous explorer is now the All
  preferences view.

## [0.2.1] - 2026-12-16

### Fixed

- Keep the preference list rendering when an individual browser preference
  cannot be read or the bundled Zen snapshot is unavailable, and show a visible
  startup error instead of an empty page for any remaining failure.

## [0.2.0] - 2026-12-16

### Added

- Add a pinned snapshot of Zen 1.26b's published preference defaults, including
  source groups, build conditions, lock state, and installed-default comparison.

### Changed

- List all preferences exposed by Zen, prioritize profile overrides and
  verified installed-default differences, and add status/category filters.
- Show documented current/default summaries in the preference list, add source
  and verification badges, and keep unknown values behind a local reveal.
- Remove the local preset file importer to keep the page focused on built-in,
  sourced comparisons.
- Distinguish actual profile overrides from values matching installed defaults
  and values whose user-or-browser origin cannot be verified.
- Align the filter controls and move recognized browser-maintained state out of
  the default Highlights view.

### Fixed

- Fix preference selection when live observation is unavailable.

## [0.1.0] - 2026-12-16

### Added

- Explore locally set preferences with a small, sourced catalog, browser
  defaults, selected Betterfox comparisons, and opt-in Boolean controls.
- Compare additional locally selected preset files without executing them or
  applying their settings; keep Smoothfox alternatives separate.
