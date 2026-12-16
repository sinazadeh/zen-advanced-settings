# Changelog

## [Unreleased]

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
