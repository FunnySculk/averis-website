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
