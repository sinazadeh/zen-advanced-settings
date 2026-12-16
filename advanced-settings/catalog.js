"use strict";

/* exported AdvancedSettingsCatalog, AdvancedSettingsFamilies, AdvancedSettingsSections, AdvancedSettingsPresets */

// Source values are pinned to Betterfox commit 067172a4b0dc90e78e5b8b94d9abfe6430c6a7be.
//
// An entry appears on the Settings page only when it has a `control`:
//   { type: "toggle" }                          a Boolean preference
//   { type: "choice", options: [{ label, value }], unit? }
//                                               alternatives to the browser
//                                               default, which is always offered.
//                                               `unit` ("seconds", "milliseconds",
//                                               "tabs", "connections", "bytes",
//                                               "MB") makes the page show every
//                                               value with it and derive option
//                                               labels, so options then omit `label`
// Other fields: `section` and `group` place it on the page; `tier` is
// "essential", "common" or "expert" (expert entries are hidden by default);
// `risk` is "safe", "tradeoff" or "may-break-sites"; `platforms` limits it to
// Services.appinfo.OS values; `evidence: "name"` marks a description inferred
// from the preference's name and published Zen default rather than a source.
const AdvancedSettingsCatalog = Object.freeze({
  "accessibility.typeaheadfind": {
    title: "Find as you type",
    description: "Start searching page text when you begin typing.",
    category: "Browsing",
    firefox162: false,
    section: "browsing",
    group: "Pages",
    tier: "common",
    risk: "safe",
    control: { type: "toggle" },
  },
  "browser.ctrlTab.sortByRecentlyUsed": {
    title: "Ctrl+Tab order",
    description:
      "Switch through recently used tabs first instead of tab-bar order.",
    category: "Tabs",
    firefox162: false,
    section: "browsing",
    group: "Tabs",
    tier: "common",
    risk: "safe",
    control: { type: "toggle" },
  },
  "browser.menu.showViewImageInfo": {
    title: "View Image Info",
    description: "Offer View Image Info in the image context menu.",
    category: "Menus",
    firefox162: false,
    recommendations: [{ source: "BetterZen", value: true }],
    section: "browsing",
    group: "Menus",
    tier: "expert",
    risk: "safe",
    control: { type: "toggle" },
  },
  "browser.aboutConfig.showWarning": {
    title: "About:config warning",
    description:
      "Show a warning before opening Firefox's advanced configuration editor.",
    warning: "Turning this off removes a safety reminder.",
    category: "Browsing",
    firefox162: true,
    recommendations: [
      { source: "Betterfox, BetterZen, Peskyfox", value: false },
    ],
    section: "browsing",
    group: "Menus",
    tier: "expert",
    risk: "tradeoff",
    control: { type: "toggle" },
  },
  "browser.newtabpage.activity-stream.showSponsored": {
    title: "Sponsored content on the New Tab page",
    description: "Control sponsored content on the browser's New Tab page.",
    category: "Browsing",
    recommendations: [
      { source: "Betterfox, BetterZen, Peskyfox", value: false },
    ],
    section: "browsing",
    group: "New Tab page",
    tier: "common",
    risk: "safe",
    control: { type: "toggle" },
  },
  "browser.contentblocking.category": {
    title: "Content blocking category",
    description: "Select the browser's content blocking category.",
    warning: "Strict protection can affect how some sites work.",
    category: "Privacy",
    recommendations: [
      { source: "Betterfox, BetterZen, Securefox", value: "strict" },
    ],
    section: "privacy",
    group: "Tracking protection",
    tier: "common",
    risk: "may-break-sites",
    control: {
      type: "choice",
      options: [
        { label: "Standard", value: "standard" },
        { label: "Strict", value: "strict" },
      ],
    },
  },
  "dom.security.https_only_mode": {
    title: "HTTPS-only mode",
    description:
      "Prefer secure HTTPS connections and warn when a site cannot use HTTPS.",
    warning: "Some sites that only support HTTP may need an exception.",
    category: "Privacy",
    recommendations: [
      { source: "Betterfox, BetterZen, Securefox", value: true },
    ],
    section: "privacy",
    group: "Connections",
    tier: "common",
    risk: "may-break-sites",
    control: { type: "toggle" },
  },
  "network.dns.disablePrefetch": {
    title: "Disable DNS prefetching",
    description:
      "Prevent the browser from resolving some domain names before navigation.",
    warning: "This can affect page-loading performance.",
    category: "Network",
    recommendations: [
      { source: "Betterfox, BetterZen, Securefox", value: true },
    ],
    section: "privacy",
    group: "Connections",
    tier: "expert",
    risk: "tradeoff",
    control: { type: "toggle" },
  },
  "network.prefetch-next": {
    title: "Prefetch linked pages",
    description:
      "Allow websites to suggest pages for the browser to fetch in advance.",
    category: "Network",
    recommendations: [
      { source: "Betterfox, BetterZen, Securefox", value: false },
    ],
    section: "privacy",
    group: "Connections",
    tier: "expert",
    risk: "tradeoff",
    control: { type: "toggle" },
  },
  "privacy.globalprivacycontrol.enabled": {
    title: "Global Privacy Control",
    description: "Send websites the Global Privacy Control signal.",
    category: "Privacy",
    recommendations: [
      { source: "Betterfox, BetterZen, Securefox", value: true },
    ],
    section: "privacy",
    group: "Tracking protection",
    tier: "common",
    risk: "safe",
    control: { type: "toggle" },
  },
  "general.smoothScroll.msdPhysics.enabled": {
    title: "Physics-based smooth scrolling",
    description: "Use the browser's physics-based smooth scrolling behavior.",
    category: "Scrolling",
    recommendations: [{ source: "Smoothfox: Smooth scrolling", value: true }],
    warning:
      "Smoothfox offers alternative configurations; do not combine them blindly.",
    section: "appearance",
    group: "Scrolling",
    tier: "common",
    risk: "safe",
    control: { type: "toggle" },
  },
  "zen.tabs.show-newtab-vertical": {
    title: "Vertical New Tab button",
    description: "Show the New Tab button in the vertical tab bar.",
    category: "Tabs",
    section: "appearance",
    group: "Tab bar",
    tier: "common",
    risk: "safe",
    control: { type: "toggle" },
  },
  "zen.urlbar.behavior": {
    title: "Address bar behavior",
    description:
      "Choose standard, floating, or keyboard-focused floating address bar behavior.",
    category: "Browsing",
  },
  "zen.view.compact.enable-at-startup": {
    title: "Compact mode at startup",
    description: "Remember whether Zen should start in compact mode.",
    category: "Appearance",
    section: "appearance",
    group: "Layout",
    tier: "common",
    risk: "safe",
    control: { type: "toggle" },
  },
  "zen.keyboard.global-shortcuts.enabled": {
    title: "Global keyboard shortcuts",
    description:
      "Enable Zen's global keyboard shortcuts on supported platforms.",
    category: "Browsing",
    section: "browsing",
    group: "Keyboard",
    tier: "expert",
    risk: "safe",
    control: { type: "toggle" },
  },

  // Performance. Descriptions follow the comments in Betterfox's Fastfox.js
  // at the pinned revision; each recommendation names the line it comes from.
  "browser.tabs.unloadOnLowMemory": {
    title: "Unload idle tabs when memory is low",
    description:
      "When the computer is running low on memory, free it by unloading tabs you have not used in a while. An unloaded tab reloads when you return to it.",
    category: "Tabs",
    section: "performance",
    group: "Memory and tabs",
    tier: "common",
    risk: "safe",
    control: { type: "toggle" },
  },
  "browser.tabs.min_inactive_duration_before_unload": {
    title: "Wait before unloading idle tabs",
    description:
      "How long a tab must sit unused before the browser may unload it when memory is low.",
    warning:
      "Shorter waits free memory sooner but make tabs reload more often.",
    category: "Tabs",
    recommendations: [
      { source: "Betterfox Fastfox (optional, commented out)", value: 300000 },
    ],
    section: "performance",
    group: "Memory and tabs",
    tier: "common",
    risk: "tradeoff",
    control: {
      type: "choice",
      unit: "milliseconds",
      options: [{ value: 300000 }, { value: 60000 }],
    },
  },
  "browser.sessionstore.max_tabs_undo": {
    title: "Closed tabs to remember",
    description:
      "How many recently closed tabs the browser keeps so you can reopen them. Remembering fewer uses a little less memory.",
    warning: "You can reopen fewer closed tabs.",
    category: "Tabs",
    recommendations: [
      { source: "Betterfox Fastfox (optional, commented out)", value: 10 },
    ],
    section: "performance",
    group: "Memory and tabs",
    tier: "common",
    risk: "tradeoff",
    control: {
      type: "choice",
      unit: "tabs",
      options: [{ value: 10 }],
    },
  },
  "browser.newtab.preload": {
    title: "Preload the New Tab page",
    description:
      "Prepare a New Tab page in the background so new tabs open faster.",
    warning: "Turning this off may cause a delay when opening a new tab.",
    category: "Tabs",
    section: "performance",
    group: "Memory and tabs",
    tier: "expert",
    risk: "tradeoff",
    control: { type: "toggle" },
  },
  "dom.ipc.processPriorityManager.backgroundUsesEcoQoS": {
    title: "Efficiency mode for background tabs",
    description:
      "On Windows 11, run background tab processes in efficiency mode to limit their resource use.",
    warning:
      "Turning this off gives background tabs full performance but uses more power.",
    category: "Performance",
    platforms: ["WINNT"],
    recommendations: [
      { source: "BetterZen (optional, commented out)", value: true },
    ],
    section: "performance",
    group: "Memory and tabs",
    tier: "expert",
    risk: "tradeoff",
    control: { type: "toggle" },
  },
  "gfx.content.skia-font-cache-size": {
    title: "Font cache size",
    description:
      "Keep more font data in memory so pages with a lot of text or many fonts draw faster.",
    warning: "Uses more memory.",
    category: "Performance",
    recommendations: [{ source: "Betterfox Fastfox", value: 20 }],
    section: "performance",
    group: "Page loading and graphics",
    tier: "common",
    risk: "tradeoff",
    control: {
      type: "choice",
      unit: "MB",
      options: [{ value: 20 }],
    },
  },
  "gfx.canvas.accelerated.cache-size": {
    title: "Canvas graphics cache size",
    description:
      "Size of the cache used by hardware-accelerated canvas graphics. A larger cache can help graphics-heavy pages.",
    warning:
      "Uses more memory. Accelerated canvas can cause problems on some Windows PCs with integrated graphics.",
    category: "Performance",
    recommendations: [{ source: "Betterfox Fastfox", value: 512 }],
    section: "performance",
    group: "Page loading and graphics",
    tier: "expert",
    risk: "tradeoff",
    control: {
      type: "choice",
      options: [{ label: "512", value: 512 }],
    },
  },
  "media.cache_readahead_limit": {
    title: "Video buffering ahead",
    description:
      "How much playback the browser may download ahead of what you are watching. Does not apply to videos above 720p that use adaptive streaming.",
    warning: "Buffering far ahead uses more network and memory.",
    category: "Media",
    recommendations: [{ source: "Betterfox Fastfox", value: 3600 }],
    section: "performance",
    group: "Page loading and graphics",
    tier: "common",
    risk: "tradeoff",
    control: {
      type: "choice",
      unit: "seconds",
      options: [{ value: 3600 }],
    },
  },
  "image.mem.decode_bytes_at_a_time": {
    title: "Image decoding chunk size",
    description:
      "How much of an image the browser decodes in each step. Larger chunks can speed up image-heavy pages.",
    category: "Media",
    recommendations: [{ source: "Betterfox Fastfox", value: 32768 }],
    section: "performance",
    group: "Page loading and graphics",
    tier: "expert",
    risk: "tradeoff",
    control: {
      type: "choice",
      unit: "bytes",
      options: [{ value: 32768 }],
    },
  },
  "network.dnsCacheExpiration": {
    title: "Keep website addresses cached longer",
    description:
      "How long the browser remembers the address it looked up for a site. Ignored when encrypted DNS (DoH/TRR) is used.",
    category: "Network",
    recommendations: [{ source: "Betterfox Fastfox", value: 3600 }],
    section: "performance",
    group: "Network",
    tier: "common",
    risk: "safe",
    control: {
      type: "choice",
      unit: "seconds",
      options: [{ value: 3600 }],
    },
  },
  "network.http.max-persistent-connections-per-server": {
    title: "Connections per website",
    description:
      "How many simultaneous connections the browser opens to one server for downloads.",
    warning: "Betterfox notes that anything above 10 is excessive.",
    category: "Network",
    recommendations: [{ source: "Betterfox Fastfox", value: 10 }],
    section: "performance",
    group: "Network",
    tier: "expert",
    risk: "tradeoff",
    control: {
      type: "choice",
      unit: "connections",
      options: [{ value: 10 }],
    },
  },
  "network.http.max-connections": {
    title: "Total connections",
    description:
      "The most simultaneous HTTP connections the browser keeps open across all sites.",
    category: "Network",
    recommendations: [{ source: "Betterfox Fastfox", value: 1800 }],
    section: "performance",
    group: "Network",
    tier: "expert",
    risk: "tradeoff",
    control: {
      type: "choice",
      unit: "connections",
      options: [{ value: 1800 }],
    },
  },
  "zen.view.compact.animate-sidebar": {
    title: "Animate the compact-mode sidebar",
    description:
      "Animate the sidebar sliding in and out in compact mode. Turn off for a snappier feel on slower computers.",
    category: "Appearance",
    evidence: "name",
    section: "performance",
    group: "Animations",
    tier: "common",
    risk: "safe",
    control: { type: "toggle" },
  },
  "zen.downloads.download-animation": {
    title: "Download animation",
    description:
      "Show an animation when a download starts. Turn off to skip it.",
    category: "Appearance",
    evidence: "name",
    section: "performance",
    group: "Animations",
    tier: "common",
    risk: "safe",
    control: { type: "toggle" },
  },
});

// Sections of the Settings page, in display order.
const AdvancedSettingsSections = Object.freeze([
  {
    id: "performance",
    title: "Performance",
    description:
      "Speed and memory use. Most of these trade memory or network use for responsiveness.",
  },
  {
    id: "privacy",
    title: "Privacy and security",
    description: "Tracking protection and secure connections.",
  },
  {
    id: "browsing",
    title: "Browsing and tabs",
    description: "How pages, tabs, menus and the New Tab page behave.",
  },
  {
    id: "appearance",
    title: "Appearance",
    description: "Layout and scrolling.",
  },
]);

// Bundles of catalog entries. Applying one always shows a preview first, and
// every value must be one of the entry's control options (or a Boolean).
const AdvancedSettingsPresets = Object.freeze([
  {
    id: "faster-browsing",
    title: "Faster browsing",
    description:
      "Larger caches and longer buffering for smoother pages and video. Uses somewhat more memory and network.",
    source: "Betterfox Fastfox",
    values: Object.freeze({
      "gfx.content.skia-font-cache-size": 20,
      "media.cache_readahead_limit": 3600,
      "network.dnsCacheExpiration": 3600,
      "image.mem.decode_bytes_at_a_time": 32768,
    }),
  },
  {
    id: "save-memory",
    title: "Save memory",
    description:
      "Unload idle tabs sooner and remember fewer closed tabs. Tabs you have not used for a while may reload when you return.",
    source: "Betterfox Fastfox (optional lines)",
    values: Object.freeze({
      "browser.tabs.unloadOnLowMemory": true,
      "browser.tabs.min_inactive_duration_before_unload": 300000,
      "browser.sessionstore.max_tabs_undo": 10,
    }),
  },
  {
    id: "stronger-privacy",
    title: "Stronger privacy",
    description:
      "Turns on the privacy settings that Betterfox, BetterZen, Securefox and Peskyfox recommend. Strict blocking and HTTPS-only mode can affect how some sites work.",
    source: "Betterfox, BetterZen, Securefox, Peskyfox",
    values: Object.freeze({
      "browser.contentblocking.category": "strict",
      "dom.security.https_only_mode": true,
      "privacy.globalprivacycontrol.enabled": true,
      "browser.newtabpage.activity-stream.showSponsored": false,
      "network.prefetch-next": false,
      "network.dns.disablePrefetch": true,
    }),
  },
]);

const AdvancedSettingsFamilies = Object.freeze([
  {
    pattern: /^services\.settings\..+\.last_check$/,
    description:
      "This family records when a Remote Settings collection was last checked. It is browser-maintained status.",
  },
  {
    pattern: /^app\.update\.lastUpdateTime\./,
    description:
      "This family records when browser maintenance or update tasks last ran.",
  },
  {
    pattern: /^services\.sync\.prefs\.sync-seen\./,
    description:
      "This family records Sync bookkeeping about preferences, rather than the preference itself.",
  },
  {
    pattern: /^services\.sync\..+\.(lastSync|syncID)$/,
    description:
      "This family holds Sync timestamps or identifiers for individual data collections.",
  },
  {
    pattern: /^extensions\.webextensions\.ExtensionStorageIDB\.migrated\./,
    description:
      "This family records extension-storage migration status maintained by the browser.",
  },
  {
    pattern: /^(uc\.calmerzen\.|uc\.fixcontext\.|uc\.hidecontext\.)/,
    description:
      "This family belongs to Calmer Zen or its older preference names; its own settings page manages those choices.",
  },
  {
    pattern: /^zen\.sitegroups\./,
    description:
      "This namespace is used for site-group settings or stored group data.",
  },
  {
    pattern: /^services\.settings\./,
    description:
      "This namespace is used by the browser's Remote Settings service and its bookkeeping.",
  },
  {
    pattern: /^services\.sync\./,
    description:
      "This namespace contains Sync configuration or browser-maintained Sync state.",
  },
]);
