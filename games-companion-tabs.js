(() => {
  "use strict";
  const STORAGE_KEY = "theHubGamesCompanionTabsV1";
  const screen = document.getElementById("games-calendar-screen");
  if (!screen) return;
  const tabHost = document.getElementById("games-companion-open-tabs");
  const libraryView = document.getElementById("games-library-view");
  const workspace = document.getElementById("games-companion-workspace");
  const picker = document.getElementById("games-companion-picker");
  const addButton = document.getElementById("games-companion-add");
  const launchButton = document.getElementById("games-companion-launch");
  const bridgeStatus = document.getElementById("games-companion-bridge-status");
  const marathonView = document.getElementById("games-companion-marathon");
  const emptyView = document.getElementById("games-companion-empty");
  if (!tabHost || !libraryView || !workspace || !picker || !addButton) return;

  const catalogue = {
    marathon: { id: "marathon", label: "MARATHON", icon: "M", available: true }
  };
  let openTabs = [];
  let activeTab = "library";

  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    if (Array.isArray(saved.openTabs)) {
      openTabs = saved.openTabs.filter(id => catalogue[id]?.available).filter((id, i, all) => all.indexOf(id) === i);
    }
    if (saved.activeTab === "library" || openTabs.includes(saved.activeTab)) activeTab = saved.activeTab;
  } catch (_) { /* Use the default library tab when storage is unavailable. */ }

  const save = () => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ openTabs, activeTab })); } catch (_) {}
  };
  const selectTab = id => {
    if (id !== "library" && !openTabs.includes(id)) return;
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
    if (activeTab === id) activeTab = "library";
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
    screen.querySelector('[data-companion-tab="library"]').classList.toggle("is-active", activeTab === "library");
    screen.querySelector('[data-companion-tab="library"]').setAttribute("aria-current", activeTab === "library" ? "page" : "false");
    libraryView.hidden = activeTab !== "library";
    workspace.hidden = activeTab === "library";
    marathonView.hidden = activeTab !== "marathon";
    emptyView.hidden = activeTab === "marathon";
    if (launchButton) {
      const connected = Boolean(window.chrome?.webview?.postMessage);
      launchButton.disabled = !connected;
      if (bridgeStatus) bridgeStatus.textContent = connected
        ? "Desktop bridge detected. You can launch the installed companion."
        : "Desktop bridge not connected on this website test.";
    }
  }
  addButton.addEventListener("click", () => {
    picker.hidden = !picker.hidden;
    addButton.setAttribute("aria-expanded", String(!picker.hidden));
  });
  picker.addEventListener("click", event => {
    const button = event.target.closest("[data-open-companion]");
    if (button) openCompanion(button.dataset.openCompanion);
  });
  document.addEventListener("click", event => {
    if (!picker.hidden && !picker.contains(event.target) && !addButton.contains(event.target)) {
      picker.hidden = true;
      addButton.setAttribute("aria-expanded", "false");
    }
  });
  launchButton?.addEventListener("click", () => {
    if (!window.chrome?.webview?.postMessage) return;
    window.chrome.webview.postMessage({ type: "games-companion-launch", gameId: "marathon" });
    if (bridgeStatus) bridgeStatus.textContent = "Launch request sent to the desktop Hub.";
  });
  render();
  document.addEventListener("sports:screen-changed", event => {
    if (event.detail?.screen === "games-calendar-screen") render();
  });
})();