"use strict";

const header = document.querySelector(".site-header");
const nav = document.querySelector(".site-nav");
const menu = document.querySelector(".menu-toggle");
const compact = matchMedia("(max-width: 1090px)");

function setMenu(open, restoreFocus = false) {
  nav.dataset.open = String(open);
  menu.setAttribute("aria-expanded", String(open));
  nav.inert = compact.matches && !open;
  if (restoreFocus) menu.focus();
}

header.classList.add("nav-enhanced");
menu.hidden = false;
setMenu(false);
menu.addEventListener("click", () => setMenu(menu.getAttribute("aria-expanded") !== "true"));
compact.addEventListener("change", () => {
  const restoreFocus = compact.matches && nav.contains(document.activeElement);
  setMenu(false, restoreFocus);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    setMenu(false, true);
  }
});
document.addEventListener("click", (event) => {
  if (menu.getAttribute("aria-expanded") === "true" && !header.contains(event.target)) {
    setMenu(false, nav.contains(document.activeElement));
  }
});

const toc = document.querySelector(".rules-toc");
if (toc) {
  const markSection = () => {
    for (const link of toc.querySelectorAll("a")) {
      if (link.hash === location.hash) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
  };
  markSection();
  addEventListener("hashchange", markSection);
}

const soundButton = document.querySelector(".sound-toggle");
const Audio = window.AudioContext || window.webkitAudioContext;
if (Audio && soundButton) {
  let enabled = false;
  let context;
  try { enabled = localStorage.getItem("averis-sound") === "on"; } catch { /* Storage may be unavailable. */ }

  function updateSoundButton() {
    soundButton.setAttribute("aria-pressed", String(enabled));
    soundButton.querySelector("[data-sound-state]").textContent = enabled ? "вкл." : "выкл.";
  }

  async function playSound() {
    try {
      context ??= new Audio();
      if (context.state !== "running") await context.resume();
      if (!enabled) return;
      const shutter = context.createOscillator();
      const level = context.createGain();
      const at = context.currentTime;
      shutter.frequency.setValueAtTime(620, at);
      shutter.frequency.exponentialRampToValueAtTime(460, at + .085);
      level.gain.setValueAtTime(.0001, at);
      level.gain.exponentialRampToValueAtTime(.024, at + .008);
      level.gain.exponentialRampToValueAtTime(.0001, at + .095);
      shutter.connect(level).connect(context.destination);
      shutter.onended = () => { shutter.disconnect(); level.disconnect(); };
      shutter.start(at);
      shutter.stop(at + .1);
    } catch { /* The interface also works without audio playback. */ }
  }

  soundButton.hidden = false;
  updateSoundButton();
  soundButton.addEventListener("click", () => {
    enabled = !enabled;
    try { localStorage.setItem("averis-sound", enabled ? "on" : "off"); } catch { /* Session-only setting. */ }
    updateSoundButton();
    if (enabled) void playSound();
  });
  menu.addEventListener("click", () => { if (enabled) void playSound(); });
}

// Filter the original rule rows in place so links, numbering and text stay intact.
if (toc) {
  const box = toc.querySelector(".search");
  const field = box.querySelector("#query");
  const reset = box.querySelector("#reset");
  const matches = box.querySelector("#matches");
  const normalize = value => value.toLocaleLowerCase("ru").replaceAll("ё", "е").trim();
  const sections = [...document.querySelectorAll(".rules-group")].map(group => ({
    group,
    link: toc.querySelector('a[href="#' + group.id + '"]').closest("li"),
    rows: [...group.querySelectorAll(".rules-row")].map(row => ({
      row, text: normalize(group.querySelector("h2").textContent + " " + [...row.querySelectorAll(".rule-id,h3,p")].map(node => node.textContent).join(" "))
    }))
  }));
  function filterRules() {
    const query = normalize(field.value);
    const words = query.split(/\s+/);
    let count = 0;
    for (const { group, link, rows } of sections) {
      let found = 0;
      for (const { row, text } of rows) {
        row.hidden = !words.every(word => text.includes(word));
        if (!row.hidden) found++;
      }
      group.hidden = link.hidden = !found;
      count += found;
    }
    reset.hidden = !query;
    matches.textContent = !query ? "" : count ? "Найдено пунктов — " + count : "Совпадений нет. Попробуй другое слово.";
  }
  function showAll() {
    field.value = "";
    filterRules();
  }
  field.addEventListener("input", filterRules);
  reset.addEventListener("click", () => { showAll(); field.focus(); });
  addEventListener("hashchange", () => {
    const selected = sections.find(s => "#" + s.group.id === location.hash);
    if (selected?.group.hidden) {
      showAll();
      selected.group.scrollIntoView();
    }
  });
  box.hidden = false;
  filterRules();
}
