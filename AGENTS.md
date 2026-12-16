# Advanced Settings development

The active mod is `advanced-settings.uc.js`, `advanced-settings/`,
`theme.json`, `preferences.json`, and the empty `chrome.css`. The inherited
Calmer Zen code and guidance are retained as references, not loaded by the
new mod. Keep the two mods independent and able to coexist.

Read [zcm-advanced-settings](.claude/skills/zcm-advanced-settings/SKILL.md)
before changing the catalog, settings page, or loader.

The source browser profile is private: never commit, upload, or log profile
data. Preference names and values are untrusted; insert them using
`textContent`. Unknown explanations and default values must be labeled as
unverified. Do not copy raw user preferences into sample data.

Preserve `LICENSE` and the Calmer Zen, KiKaraage, Tab Groups and Context Menu
Icons credits in inherited files. Keep changes opt-in and reversible.
Run `node --test "tests/*.test.mjs"`, Prettier, ESLint, and `git diff --check`.
Use an isolated Zen profile for browser validation.

## Inherited reference skills

These are Calmer Zen references, not instructions for the new mod:
[zcm-browser-validation](.claude/skills/zcm-browser-validation/SKILL.md),
[zcm-ci-workflows](.claude/skills/zcm-ci-workflows/SKILL.md),
[zcm-item-list](.claude/skills/zcm-item-list/SKILL.md),
[zcm-loader](.claude/skills/zcm-loader/SKILL.md),
[zcm-release](.claude/skills/zcm-release/SKILL.md),
[zcm-style-options](.claude/skills/zcm-style-options/SKILL.md),
[zcm-zen-updates](.claude/skills/zcm-zen-updates/SKILL.md).

## Inherited reference agents

[zcm-checks-runner](.claude/agents/zcm-checks-runner.md),
[zcm-code-reviewer](.claude/agents/zcm-code-reviewer.md),
[zcm-css-reviewer](.claude/agents/zcm-css-reviewer.md),
[zcm-docs-updater](.claude/agents/zcm-docs-updater.md),
[zcm-security-auditor](.claude/agents/zcm-security-auditor.md),
[zcm-test-writer](.claude/agents/zcm-test-writer.md).

## Inherited reference commands

[zcm-add-option](.claude/commands/zcm-add-option.md),
[zcm-check](.claude/commands/zcm-check.md),
[zcm-prepare-release](.claude/commands/zcm-prepare-release.md),
[zcm-review](.claude/commands/zcm-review.md).
