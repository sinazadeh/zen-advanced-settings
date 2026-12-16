// ==UserScript==
// @name           Advanced Settings
// @description    Explore browser preferences.
// @include        main
// ==/UserScript==

(() => {
  window.ZenAdvancedSettings?.unload();
  const scriptURL = Components.stack.filename
    .split(" -> ")
    .pop()
    .replace(/[?#].*$/, "");
  const settingsURL = new URL("advanced-settings/settings.html", scriptURL)
    .href;
  const sources = new Set([
    "https://github.com/yokoffing/Betterfox/tree/067172a4b0dc90e78e5b8b94d9abfe6430c6a7be",
    "https://github.com/yokoffing/Betterfox/blob/067172a4b0dc90e78e5b8b94d9abfe6430c6a7be/Fastfox.js",
    "https://github.com/mozilla-firefox/firefox/blob/FIREFOX_162_0_RELEASE/browser/app/profile/firefox.js",
    "https://github.com/zen-browser/desktop/tree/1.26b/prefs",
  ]);
  const hookedWindows = new Set();
  let unloaded = false;

  function openSettings() {
    const existing = gBrowser.tabs.find(
      (tab) =>
        tab.linkedBrowser?.currentURI?.spec?.split("#")[0] === settingsURL,
    );
    gBrowser.selectedTab = existing ?? gBrowser.addTrustedTab(settingsURL);
  }

  function onPreferencesClick(event) {
    const button = event.target.closest?.(".sineItemConfigureButton");
    if (
      event.button === 0 &&
      button?.closest(".sineItem")?.getAttribute("mod-id") ===
        "zen-advanced-settings"
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      openSettings();
    }
  }

  function hookModCard(browser) {
    if (
      !/^about:(preferences|settings)(?:[?#]|$)/.test(
        browser.currentURI?.spec ?? "",
      )
    ) {
      return;
    }
    const win = browser.contentWindow;
    if (
      unloaded ||
      !win ||
      hookedWindows.has(win) ||
      !/^about:(preferences|settings)/.test(String(win.location?.href))
    ) {
      return;
    }
    hookedWindows.add(win);
    win.addEventListener("click", onPreferencesClick, true);
    win.addEventListener("unload", onPreferencesUnload, { once: true });
  }

  function onPreferencesUnload(event) {
    hookedWindows.delete(event.currentTarget);
  }

  function openSource(url) {
    if (
      unloaded ||
      !sources.has(url) ||
      typeof window.openTrustedLinkIn !== "function"
    ) {
      return false;
    }
    window.openTrustedLinkIn(url, "tab", { relatedToCurrent: true });
    return true;
  }

  const progressListener = {
    onLocationChange(browser, progress) {
      if (progress?.isTopLevel) hookModCard(browser);
    },
    onStateChange(browser, progress, _request, flags) {
      if (
        progress?.isTopLevel &&
        flags & Ci.nsIWebProgressListener.STATE_STOP
      ) {
        hookModCard(browser);
      }
    },
  };
  const menu = document.getElementById("toolbar-context-menu");
  const item = menu && document.createXULElement("menuitem");
  if (item) {
    item.id = "zen-advanced-settings-open";
    item.setAttribute("label", "Advanced Settings…");
    item.addEventListener("command", openSettings);
    menu.append(item);
  }
  gBrowser.addTabsProgressListener(progressListener);
  gBrowser.browsers.forEach(hookModCard);

  function unload() {
    if (unloaded) return;
    unloaded = true;
    item?.remove();
    gBrowser.removeTabsProgressListener(progressListener);
    for (const win of hookedWindows) {
      win.removeEventListener("click", onPreferencesClick, true);
      win.removeEventListener("unload", onPreferencesUnload);
    }
    hookedWindows.clear();
    if (window.ZenAdvancedSettings === api) delete window.ZenAdvancedSettings;
  }

  const api = { openSettings, openSource, settingsURL, unload };
  window.ZenAdvancedSettings = api;
  try {
    window.addUnloadListener?.(unload);
  } catch (error) {
    console.error("[Advanced Settings] Could not register live unload", error);
  }
})();
