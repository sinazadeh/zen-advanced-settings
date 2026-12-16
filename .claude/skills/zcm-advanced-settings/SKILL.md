---
name: zcm-advanced-settings
description: Advanced Settings loader, browser preference privacy and sourced comparisons. Use when changing the Advanced Settings page, catalog, loader or browser preference controls.
---

# Advanced Settings

`advanced-settings.uc.js` opens the chrome-privileged page and hooks Sine's
gear. It has its own Sine identity and unloads its menu and event hooks.
`advanced-settings/settings.js` is the All preferences view (user-valued prefs
plus the curated catalog; fictional sample data outside Zen) and owns the one
write path, `applyChanges`/`undoLastChange`. `advanced-settings/quick.js` is the
default Settings view built from catalog entries that have a `control`.

A catalog entry gets a Settings control only with `section`, `group`, `tier`
(`expert` is hidden by default), `risk` and `control` (`toggle`, or `choice`
with options besides the always-offered browser default); see the comment at
the top of `catalog.js`. Preset values must be valid options. Performance
descriptions follow Betterfox Fastfox at the pinned revision; use
`evidence: "name"` when only a name or published Zen default supports the
description. Every write goes through `applyChanges`: it checks type, lock and
activity, snapshots the old value for Undo (memory only) and never prompts.

Preference names and values can contain personal data. Never copy a profile
or its identifiers into source, logs, tests, or web requests. Unknown values
are hidden until explicitly revealed; always use `textContent`. Never
read or edit `prefs.js`: use the browser preference API.

`catalog.js` is deliberately incomplete. Add explanations only after
checking authoritative sources and include the browser version. Label
unverified values as unknown rather than guessing. The current Betterfox
entries use the revision cited in README; Smoothfox options are alternatives,
not one preset. Firefox defaults must be labeled by version and edition,
and comparing them to Zen must not imply a proven cause.

`AdvancedSettingsPresets` in `catalog.js` are built-in bundles of catalogued
entries; there is no importer. Smoothfox options stay alternatives, never a
preset. Never fetch a preset automatically or send profile preferences to an
external service.

Only catalogued prefs with a `control` can be changed, and presets never apply
without a preview. Respect locked prefs and report failures. Browser
preferences persist after unload. Validate
with Node tests and a separate, disposable Zen profile; never test writes
against the user's real profile.
