---
name: zcm-advanced-settings
description: Advanced Settings loader, browser preference privacy and sourced comparisons. Use when changing the Advanced Settings page, catalog, loader or browser preference controls.
---

# Advanced Settings

`advanced-settings.uc.js` opens the chrome-privileged page and hooks Sine's
gear. It has its own Sine identity and unloads its menu and event hooks.
`advanced-settings/settings.js` lists user-valued prefs plus the curated
catalog; outside Zen it uses fictional sample data.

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

`presets.js` parses optional locally selected files without evaluating
JavaScript or saving data. Keep imported source labels explicitly unverified,
retain Smoothfox's alternative headings, and report ignored syntax. Treat
imported names and values as untrusted. Never fetch a preset automatically or
send profile preferences to an external service.

Only documented Boolean prefs have controls. A user must explicitly confirm
changes or resets; respect locked prefs, report failures and never apply a
preset automatically. Browser preferences persist after unload. Validate
with Node tests and a separate, disposable Zen profile; never test writes
against the user's real profile.
