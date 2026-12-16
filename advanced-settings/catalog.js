"use strict";

/* exported AdvancedSettingsCatalog, AdvancedSettingsFamilies */

// Source values are pinned to Betterfox commit 067172a4b0dc90e78e5b8b94d9abfe6430c6a7be.
const AdvancedSettingsCatalog = Object.freeze({
  "accessibility.typeaheadfind": {
    title: "Find as you type",
    description: "Start searching page text when you begin typing.",
    category: "Browsing",
    firefox162: false,
  },
  "browser.ctrlTab.sortByRecentlyUsed": {
    title: "Ctrl+Tab order",
    description:
      "Switch through recently used tabs first instead of tab-bar order.",
    category: "Tabs",
    firefox162: false,
  },
  "browser.menu.showViewImageInfo": {
    title: "View Image Info",
    description: "Offer View Image Info in the image context menu.",
    category: "Menus",
    firefox162: false,
    recommendations: [{ source: "BetterZen", value: true }],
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
  },
  "browser.newtabpage.activity-stream.showSponsored": {
    title: "Sponsored content on the New Tab page",
    description: "Control sponsored content on the browser's New Tab page.",
    category: "Browsing",
    recommendations: [
      { source: "Betterfox, BetterZen, Peskyfox", value: false },
    ],
  },
  "browser.contentblocking.category": {
    title: "Content blocking category",
    description: "Select the browser's content blocking category.",
    warning: "Strict protection can affect how some sites work.",
    category: "Privacy",
    recommendations: [
      { source: "Betterfox, BetterZen, Securefox", value: "strict" },
    ],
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
  },
  "network.prefetch-next": {
    title: "Prefetch linked pages",
    description:
      "Allow websites to suggest pages for the browser to fetch in advance.",
    category: "Network",
    recommendations: [
      { source: "Betterfox, BetterZen, Securefox", value: false },
    ],
  },
  "privacy.globalprivacycontrol.enabled": {
    title: "Global Privacy Control",
    description: "Send websites the Global Privacy Control signal.",
    category: "Privacy",
    recommendations: [
      { source: "Betterfox, BetterZen, Securefox", value: true },
    ],
  },
  "general.smoothScroll.msdPhysics.enabled": {
    title: "Physics-based smooth scrolling",
    description: "Use the browser's physics-based smooth scrolling behavior.",
    category: "Scrolling",
    recommendations: [{ source: "Smoothfox: Smooth scrolling", value: true }],
    warning:
      "Smoothfox offers alternative configurations; do not combine them blindly.",
  },
  "zen.tabs.show-newtab-vertical": {
    title: "Vertical New Tab button",
    description: "Show the New Tab button in the vertical tab bar.",
    category: "Tabs",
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
  },
  "zen.keyboard.global-shortcuts.enabled": {
    title: "Global keyboard shortcuts",
    description:
      "Enable Zen's global keyboard shortcuts on supported platforms.",
    category: "Browsing",
  },
});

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
