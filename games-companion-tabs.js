(() => {
  "use strict";
  const STORAGE_KEY = "theHubGamesCompanionTabsV2";
  const LEGACY_STORAGE_KEY = "theHubGamesCompanionTabsV1";
  const screen = document.getElementById("games-calendar-screen");
  if (!screen) return;
  const tabHost = document.getElementById("games-companion-open-tabs");
  const libraryView = document.getElementById("games-library-view");
  const directoryView = document.getElementById("games-companion-directory");
  const workspace = document.getElementById("games-companion-workspace");
  const picker = document.getElementById("games-companion-picker");
  const addButton = document.getElementById("games-companion-add");
  const launchButton = document.getElementById("games-companion-launch");
  const bridgeStatus = document.getElementById("games-companion-bridge-status");
  const marathonView = document.getElementById("games-companion-marathon");
  const emptyView = document.getElementById("games-companion-empty");
  const deviceNote = document.getElementById("games-companion-device-note");
  const isMobileDevice = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (!tabHost || !libraryView || !workspace || !picker || !addButton) return;

  const catalogue = {
    marathon: { id: "marathon", label: "MARATHON", icon: "M", available: true },
    "destiny-2": { id: "destiny-2", label: "DESTINY 2", icon: "D", available: true, planned: true, title: "Destiny 2", detail: "A planned companion for activities, loadouts, vendors and progression." },
    "helldivers-2": { id: "helldivers-2", label: "HELLDIVERS 2", icon: "H", available: true, planned: true, title: "Helldivers 2", detail: "A planned companion for operations, war progress, stratagems and loadouts." },
    "the-division-2": { id: "the-division-2", label: "THE DIVISION 2", icon: "D", available: true, planned: true, title: "The Division 2", detail: "A planned companion for builds, gear, activities and seasonal progression." }
  };
  let openTabs = [];
  let activeTab = "directory";

  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY) || "{}");
    if (Array.isArray(saved.openTabs)) {
      openTabs = saved.openTabs.filter(id => catalogue[id]?.available).filter((id, i, all) => all.indexOf(id) === i);
    }
    if (localStorage.getItem(STORAGE_KEY)) {
      if (saved.activeTab === "directory" || saved.activeTab === "library" || openTabs.includes(saved.activeTab)) activeTab = saved.activeTab;
    } else {
      activeTab = "directory"; // Upgrade existing installs to the new companion-directory landing view.
    }
  } catch (_) { /* Use the default library tab when storage is unavailable. */ }

  const save = () => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ openTabs, activeTab })); } catch (_) {}
  };
  const selectTab = id => {
    if (id !== "directory" && id !== "library" && !openTabs.includes(id)) return;
    activeTab = id;
    render();
    save();
  };
  const openCompanion = id => {
    if (!catalogue[id]?.available) return;
    if (!openTabs.includes(id)) openTabs.push(id);
    picker.hidden = true;
    addButton.setAttribute("aria-expanded", "false");
    selectTab(id);
  };
  const closeCompanion = id => {
    openTabs = openTabs.filter(tab => tab !== id);
    if (activeTab === id) activeTab = "directory";
    render();
    save();
  };
  function render() {
    tabHost.replaceChildren();
    openTabs.forEach(id => {
      const item = catalogue[id];
      const tab = document.createElement("div");
      tab.className = "games-companion-tab-wrap" + (activeTab === id ? " is-active" : "");
      const select = document.createElement("button");
      select.type = "button";
      select.className = "games-companion-tab";
      select.dataset.companionTab = id;
      select.setAttribute("role", "tab");
      select.setAttribute("aria-selected", String(activeTab === id));
      const mark = document.createElement("span");
      mark.className = "games-companion-tab-icon";
      mark.textContent = item.icon;
      const label = document.createElement("span");
      label.textContent = item.label;
      const close = document.createElement("button");
      close.type = "button";
      close.className = "games-companion-tab-close";
      close.setAttribute("aria-label", "Close " + item.label + " tab");
      close.textContent = "×";
      close.addEventListener("click", event => { event.stopPropagation(); closeCompanion(id); });
      select.append(mark, label);
      select.addEventListener("click", () => selectTab(id));
      tab.append(select, close);
      tabHost.append(tab);
    });
    screen.querySelectorAll("[data-companion-tab]").forEach(button => {
      const active = button.dataset.companionTab === activeTab;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-current", active ? "page" : "false");
    });
    directoryView.hidden = activeTab !== "directory";
    libraryView.hidden = activeTab !== "library";
    workspace.hidden = activeTab === "library" || activeTab === "directory";
    marathonView.hidden = activeTab !== "marathon";
    emptyView.hidden = activeTab === "marathon" || activeTab === "library" || activeTab === "directory";
    if (activeTab !== "marathon" && activeTab !== "library" && activeTab !== "directory") {
      const item = catalogue[activeTab];
      const title = emptyView.querySelector("strong");
      const detail = emptyView.querySelector("p");
      if (title) title.textContent = item ? item.title + " companion · planned" : "Companion unavailable";
      if (detail) detail.textContent = item?.detail || "This companion profile is not available yet.";
    }
    if (launchButton) {
      const connected = Boolean(window.chrome?.webview?.postMessage);
      launchButton.disabled = !connected;
      launchButton.hidden = isMobileDevice;
      if (bridgeStatus) bridgeStatus.textContent = connected
        ? "The Hub for Windows is connected. Launch the installed Gaming Companion."
        : isMobileDevice
          ? "Mobile workspace ready. Windows app launching is available from your PC."
          : "Open Games Hub in The Hub for Windows to launch the native companion.";
      if (deviceNote) deviceNote.hidden = !isMobileDevice;
    }
  }
  addButton.addEventListener("click", () => {
    picker.hidden = !picker.hidden;
    addButton.setAttribute("aria-expanded", String(!picker.hidden));
  });
  const handleOpenCompanion = event => {
    const button = event.target.closest("[data-open-companion]");
    if (button) openCompanion(button.dataset.openCompanion);
  };
  picker.addEventListener("click", handleOpenCompanion);
  directoryView?.addEventListener("click", handleOpenCompanion);
  document.addEventListener("click", event => {
    if (!picker.hidden && !picker.contains(event.target) && !addButton.contains(event.target)) {
      picker.hidden = true;
      addButton.setAttribute("aria-expanded", "false");
    }
  });
  launchButton?.addEventListener("click", () => {
    if (!window.chrome?.webview?.postMessage) return;
    launchButton.disabled = true;
    if (bridgeStatus) bridgeStatus.textContent = "Opening Gaming Companion…";
    window.chrome.webview.postMessage({ type: "games-companion-launch", gameId: "marathon" });
  });
  window.chrome?.webview?.addEventListener("message", event => {
    if (event.data?.type !== "games-companion-launch-result") return;
    if (bridgeStatus) bridgeStatus.textContent = event.data.message || (event.data.success ? "Gaming Companion opened." : "Gaming Companion could not be opened.");
    if (launchButton) launchButton.disabled = false;
  });
  render();
  document.addEventListener("sports:screen-changed", event => {
    if (event.detail?.screen === "games-calendar-screen") render();
  });
})();