/* =========================================================================
   app.js — shell behaviour (classic script, no modules, no network)
   Language + theme toggles, slide rail & progress, scroll reveal, copy
   buttons, help dialog, presenter mode (keyboard, fullscreen, view
   transitions, timer vs. planned data-time / data-dur).
   Events dispatched on document:
     "deck:slidechange" {detail:{index, id, section, presenting}}
     "deck:langchange"  {detail:{lang}}
     "deck:presenter"   {detail:{on}}
   Owner: shell.
   ========================================================================= */
(function () {
  "use strict";

  var root = document.documentElement;
  var LS_LANG = "pbs.lang";
  var LS_THEME = "color-scheme"; // MWG dark-mode-toggle storage key
  var BUDGET_S = 45 * 60;

  function store(key, value) {
    try {
      if (value == null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch (e) { /* storage blocked: still apply in-memory */ }
  }
  function read(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function emit(name, detail) { document.dispatchEvent(new CustomEvent(name, { detail: detail })); }
  function reducedMotion() { return matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function fmt(sec) {
    var neg = sec < 0; sec = Math.abs(Math.round(sec));
    var m = Math.floor(sec / 60), s = sec % 60;
    return (neg ? "-" : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }
  function parseTime(t) {
    if (!t) return 0;
    var p = String(t).split(":").map(Number);
    return p.length === 2 ? p[0] * 60 + p[1] : Number(t) || 0;
  }

  /* ---------------- Language ---------------- */
  var LANGS = ["both", "en", "fr"];
  function defaultLang() {
    if (matchMedia("(min-width: 60em)").matches) return "both";
    var nav = (navigator.language || "en").toLowerCase();
    return nav.indexOf("fr") === 0 ? "fr" : "en";
  }
  function setLang(lang, persist) {
    if (LANGS.indexOf(lang) < 0) lang = "both";
    root.setAttribute("data-lang", lang);
    root.setAttribute("lang", lang === "fr" ? "fr-CA" : "en-CA");
    $$("[data-set-lang]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-set-lang") === lang));
    });
    if (persist) store(LS_LANG, lang);
    emit("deck:langchange", { lang: lang });
  }
  function cycleLang() {
    var cur = root.getAttribute("data-lang") || "both";
    setLang(LANGS[(LANGS.indexOf(cur) + 1) % LANGS.length], true);
  }

  /* ---------------- Theme (MWG dark-mode-toggle, 3 states) ---------------- */
  var meta = document.querySelector('meta[name="color-scheme"]');
  var THEMES = ["system", "light", "dark"];
  var THEME_LABEL = {
    system: { fr: "Auto", en: "Auto" },
    light: { fr: "Clair", en: "Light" },
    dark: { fr: "Sombre", en: "Dark" }
  };
  function systemScheme() { return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"; }
  function setTheme(theme, persist) {
    if (THEMES.indexOf(theme) < 0) theme = "system";
    if (meta) meta.content = theme === "system" ? "light dark" : theme;
    root.setAttribute("data-theme", theme);
    if (persist) store(LS_THEME, theme === "system" ? null : theme);
    var btn = document.querySelector("[data-theme-toggle]");
    var label = document.querySelector("[data-theme-label]");
    var l = THEME_LABEL[theme];
    var shown = theme === "system" ? (systemScheme() === "dark" ? THEME_LABEL.dark : THEME_LABEL.light) : l;
    if (label) label.textContent = l.en === l.fr ? l.en : l.en + " / " + l.fr;
    if (btn) {
      btn.setAttribute("aria-label",
        "Theme: " + l.en + (theme === "system" ? " (currently " + shown.en.toLowerCase() + ")" : "") +
        " / Thème : " + l.fr + (theme === "system" ? " (" + shown.fr.toLowerCase() + ")" : ""));
    }
  }
  function cycleTheme() {
    var cur = root.getAttribute("data-theme") || "system";
    setTheme(THEMES[(THEMES.indexOf(cur) + 1) % THEMES.length], true);
  }

  // Apply stored prefs as early as possible.
  setLang(read(LS_LANG) || defaultLang(), false);
  setTheme(read(LS_THEME) || "system", false);
  window.addEventListener("storage", function (e) {
    if (e.key === LS_THEME) setTheme(e.newValue || "system", false);
    if (e.key === LS_LANG && e.newValue) setLang(e.newValue, false);
  });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () {
    setTheme(root.getAttribute("data-theme"), false); // refresh label only
  });

  document.addEventListener("click", function (e) {
    var t = e.target.closest ? e.target : null;
    if (!t) return;
    var langBtn = t.closest("[data-set-lang]");
    if (langBtn) { setLang(langBtn.getAttribute("data-set-lang"), true); return; }
    if (t.closest("[data-theme-toggle]")) { cycleTheme(); return; }
    if (t.closest("[data-presenter-toggle]")) { togglePresenter(); return; }
    if (t.closest("[data-presenter-exit]")) { stopPresenter(); return; }
    if (t.closest("[data-hud-prev]")) { go(current - 1); return; }
    if (t.closest("[data-hud-next]")) { go(current + 1); return; }
    if (t.closest("[data-hud-reset]")) { resetTimer(); return; }
    var copyBtn = t.closest(".copy-btn[data-copy-target]");
    if (copyBtn) { copyFrom(copyBtn); return; }
  });

  /* ---------------- Help dialog (MWG dialog) ---------------- */
  var helpDialog = document.querySelector("[data-help-dialog]");
  function openHelp() {
    if (helpDialog && !helpDialog.open) helpDialog.showModal();
  }
  // Invoker Commands are native where supported; fall back to a click listener.
  if (!("commandForElement" in HTMLButtonElement.prototype)) {
    $$("[data-help-open]").forEach(function (b) { b.addEventListener("click", openHelp); });
  }
  if (helpDialog && !("closedBy" in HTMLDialogElement.prototype)) {
    var outside = function (e) {
      var r = helpDialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    var pressedOutside = false;
    helpDialog.addEventListener("pointerdown", function (e) { pressedOutside = outside(e); });
    helpDialog.addEventListener("pointerup", function (e) { if (pressedOutside && outside(e)) helpDialog.close(); });
  }

  /* ---------------- Slides, rail, progress ---------------- */
  var slides = [];
  var current = 0;
  var railLinks = [];

  function headingOf(sec) { return sec.querySelector("h1, h2"); }

  function buildRail() {
    var list = document.querySelector("[data-rail]");
    if (!list) return;
    list.replaceChildren();
    railLinks = slides.map(function (sec, i) {
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.className = "rail__link";
      a.href = "#" + sec.id;
      if (sec.classList.contains("slide--divider")) a.classList.add("is-divider");
      var dot = document.createElement("span");
      dot.className = "rail__dot";
      dot.setAttribute("aria-hidden", "true");
      var label = document.createElement("span");
      label.className = "rail__label";
      var num = document.createElement("span");
      num.textContent = String(i + 1).padStart(2, "0") + " · ";
      label.append(num);
      var h = headingOf(sec);
      var fr = h && h.querySelector('[lang="fr"]');
      var en = h && h.querySelector('[lang="en"]');
      if (fr && en) {
        var se = document.createElement("span"); se.lang = "en"; se.textContent = en.textContent.replace(/\s+/g, " ").trim();
        var sf = document.createElement("span"); sf.lang = "fr"; sf.textContent = fr.textContent.replace(/\s+/g, " ").trim();
        label.append(se, sf);
      } else {
        var s = document.createElement("span");
        s.textContent = h ? h.textContent.replace(/\s+/g, " ").trim() : sec.id;
        label.append(s);
      }
      // rail inherits the slide accent colour
      var accent = getComputedStyle(sec).getPropertyValue("--rail-c");
      if (accent && accent.trim()) a.style.setProperty("--rail-c", accent.trim());
      a.append(dot, label);
      a.addEventListener("click", function (e) {
        if (presenting) { e.preventDefault(); go(i); }
      });
      li.append(a);
      list.append(li);
      return a;
    });
  }

  function markActive(i, fromScroll) {
    if (i < 0 || i >= slides.length) return;
    var changed = i !== current || !fromScroll;
    current = i;
    railLinks.forEach(function (a, j) {
      if (j === i) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
    if (changed) emit("deck:slidechange", { index: i, id: slides[i].id, section: slides[i], presenting: presenting });
  }

  function trackActive() {
    if (!("IntersectionObserver" in window)) return;
    var ratios = new Map();
    var io = new IntersectionObserver(function (entries) {
      if (presenting) return;
      entries.forEach(function (en) { ratios.set(en.target, en.intersectionRatio); });
      var best = -1, bestR = 0;
      slides.forEach(function (s, i) { var r = ratios.get(s) || 0; if (r > bestR) { bestR = r; best = i; } });
      if (best >= 0 && best !== current) markActive(best, true);
    }, { threshold: [0, 0.15, 0.3, 0.5, 0.7, 0.9, 1], rootMargin: "-20% 0px -20% 0px" });
    slides.forEach(function (s) { io.observe(s); });
  }

  // JS fallback for the scroll-progress bar when scroll-driven animations are unsupported.
  function progressFallback() {
    if (CSS.supports("(animation-timeline: scroll()) and (animation-range: 0% 100%)")) return;
    var bar = document.querySelector(".progress__bar");
    if (!bar) return;
    var ticking = false;
    function update() {
      ticking = false;
      var max = root.scrollHeight - root.clientHeight;
      bar.style.setProperty("--progress", max > 0 ? String(root.scrollTop / max) : "0");
    }
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }

  /* ---------------- Scroll reveal fallback ---------------- */
  function revealFallback() {
    if (CSS.supports("(animation-timeline: view()) and (animation-range: entry)")) return;
    if (reducedMotion() || !("IntersectionObserver" in window)) return;
    root.classList.add("reveal-fallback");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-visible"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    $$(".reveal").forEach(function (el) { io.observe(el); });
  }

  function indexReveals() {
    slides.forEach(function (s) {
      $$(".reveal", s).forEach(function (el, i) { el.style.setProperty("--i", String(Math.min(i, 12))); });
    });
  }

  /* ---------------- Copy buttons (MWG copy-button) ---------------- */
  var copyTimers = new WeakMap();
  var lastMessage = "";
  function svgIcon(cls, pathD) {
    var NS = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.setAttribute("class", "icon " + cls);
    var p = document.createElementNS(NS, "path");
    p.setAttribute("d", pathD);
    svg.append(p);
    return svg;
  }
  function enhanceCopyButtons() {
    $$(".copy-btn[data-copy-target]").forEach(function (btn) {
      btn.type = "button";
      if (!btn.querySelector(".icon--copy")) {
        btn.prepend(
          svgIcon("icon--copy", "M9 9h10v12H9zM5 15V3h10"),
          svgIcon("icon--check", "M5 12l5 5L20 7")
        );
      }
      if (!btn.textContent.trim()) {
        var en = document.createElement("span"); en.lang = "en"; en.textContent = "Copy";
        var fr = document.createElement("span"); fr.lang = "fr"; fr.textContent = "Copier";
        btn.append(en, fr);
        btn.classList.add("no-sep");
      }
      if (!btn.hasAttribute("aria-label")) {
        var target = document.getElementById(btn.getAttribute("data-copy-target"));
        var what = target && target.getAttribute("data-copy-label");
        btn.setAttribute("aria-label", "Copy / Copier" + (what ? " — " + what : ""));
      }
      // Wrap in a positioning context with a role=status bubble (outside the button).
      var wrap = btn.parentElement;
      if (!wrap.classList.contains("copy")) {
        wrap = document.createElement("span");
        wrap.className = "copy";
        btn.replaceWith(wrap);
        wrap.append(btn);
      }
      if (!wrap.querySelector(".copy-tip")) {
        var tip = document.createElement("span");
        tip.className = "copy-tip";
        tip.setAttribute("role", "status");
        wrap.append(tip);
      }
    });
  }
  function legacyCopy(text) {
    var prev = document.activeElement;
    var field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.className = "visually-hidden";
    document.body.append(field);
    field.select();
    try { return document.execCommand("copy"); }
    catch (e) { return false; }
    finally { field.remove(); if (prev && prev.focus) prev.focus({ preventScroll: true }); }
  }
  function copyFrom(btn) {
    var target = document.getElementById(btn.getAttribute("data-copy-target"));
    if (!target) return;
    var text = target.matches("input, textarea") ? target.value : target.innerText.trim();
    if (!text) return;
    var done = function (ok) { reportCopy(btn, ok); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(legacyCopy(text)); });
    } else {
      done(legacyCopy(text));
    }
  }
  function reportCopy(btn, ok) {
    var tip = btn.parentElement.querySelector(".copy-tip");
    clearTimeout(copyTimers.get(btn));
    btn.removeAttribute("data-copied");
    btn.removeAttribute("data-failed");
    var lang = root.getAttribute("data-lang");
    var msg = ok
      ? (lang === "fr" ? "Copié" : lang === "en" ? "Copied" : "Copied / Copié")
      : (lang === "fr" ? "Échec de la copie" : lang === "en" ? "Copy failed" : "Copy failed / Échec");
    if (msg === lastMessage) msg += "\u00A0";
    lastMessage = msg;
    if (tip) tip.textContent = "";
    btn.setAttribute(ok ? "data-copied" : "data-failed", "");
    requestAnimationFrame(function () { if (tip) tip.textContent = msg; });
    copyTimers.set(btn, setTimeout(function () {
      btn.removeAttribute("data-copied");
      btn.removeAttribute("data-failed");
      if (tip) tip.textContent = "";
    }, 2000));
  }

  /* ---------------- Presenter mode ---------------- */
  var presenting = false;
  var hud = document.querySelector("[data-presenter-hud]");
  var hudCount = document.querySelector("[data-hud-count]");
  var hudTimer = document.querySelector("[data-hud-timer]");
  var hudPlan = document.querySelector("[data-hud-plan]");
  var hudDelta = document.querySelector("[data-hud-delta]");
  var timerStart = 0;
  var timerHandle = 0;

  function vtSupportsTypes() {
    return typeof document.startViewTransition === "function" &&
      typeof window.ViewTransition === "function" && "types" in window.ViewTransition.prototype;
  }
  function withTransition(update, direction) {
    if (reducedMotion() || typeof document.startViewTransition !== "function") { update(); return; }
    try {
      var vt = vtSupportsTypes()
        ? document.startViewTransition({ update: update, types: [direction] })
        : document.startViewTransition(update);
      // Rapid navigation skips the previous transition: swallow its AbortError.
      var noop = function () {};
      if (vt && vt.ready) vt.ready.catch(noop);
      if (vt && vt.updateCallbackDone) vt.updateCallbackDone.catch(noop);
      if (vt && vt.finished) vt.finished.catch(noop);
    } catch (e) { update(); }
  }

  function showSlide(i) {
    slides.forEach(function (s, j) { s.classList.toggle("is-current", j === i); });
    var s = slides[i];
    s.scrollTop = 0;
    markActive(i, false);
    if (history.replaceState) history.replaceState(null, "", "#" + s.id);
    updateHud();
  }

  function go(i) {
    if (!slides.length) return;
    i = Math.max(0, Math.min(slides.length - 1, i));
    if (!presenting) {
      slides[i].scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
      markActive(i, false);
      return;
    }
    if (i === current && slides[i].classList.contains("is-current")) return;
    var dir = i > current ? "forward" : "backward";
    withTransition(function () { showSlide(i); }, dir);
  }

  function updateHud() {
    if (!hud || !slides.length) return;
    var s = slides[current];
    var plan = parseTime(s.getAttribute("data-time"));
    var dur = Number(s.getAttribute("data-dur")) || 0;
    var elapsed = timerStart ? (Date.now() - timerStart) / 1000 : 0;
    hudCount.textContent = (current + 1) + " / " + slides.length;
    hudTimer.textContent = fmt(elapsed);
    hudPlan.textContent = "plan " + fmt(plan) + "–" + fmt(plan + dur);
    // Delta: negative = ahead of plan, positive = behind (past this slide's planned end).
    var delta = elapsed < plan ? elapsed - plan : Math.max(0, elapsed - (plan + dur));
    hudDelta.textContent = (delta > 0 ? "+" : delta < 0 ? "" : "±") + fmt(delta);
    var state = delta <= 0 ? "ok" : delta < 60 ? "warn" : "late";
    hudDelta.setAttribute("data-state", state);
    hudDelta.title = delta < 0 ? "Ahead / En avance" : delta > 0 ? "Behind / En retard" : "On time / Dans les temps";
    hud.style.setProperty("--budget", String(Math.min(1, elapsed / BUDGET_S)));
    hud.style.setProperty("--budget-c", elapsed > BUDGET_S ? "#F28B82" : "#81C995");
  }
  function resetTimer() { timerStart = Date.now(); updateHud(); }

  function startPresenter() {
    if (presenting || !slides.length) return;
    presenting = true;
    root.classList.add("is-presenting");
    if (hud) hud.hidden = false;
    if (!timerStart) timerStart = Date.now();
    clearInterval(timerHandle);
    timerHandle = setInterval(updateHud, 1000);
    $$("[data-presenter-toggle]").forEach(function (b) { b.setAttribute("aria-pressed", "true"); });
    showSlide(current);
    var h = headingOf(slides[current]);
    if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
    emit("deck:presenter", { on: true });
  }
  function stopPresenter() {
    if (!presenting) return;
    presenting = false;
    root.classList.remove("is-presenting");
    if (hud) hud.hidden = true;
    clearInterval(timerHandle);
    slides.forEach(function (s) { s.classList.remove("is-current"); });
    $$("[data-presenter-toggle]").forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () {});
    slides[current].scrollIntoView({ block: "start" });
    emit("deck:presenter", { on: false });
  }
  function togglePresenter() { if (presenting) stopPresenter(); else startPresenter(); }
  function toggleFullscreen() {
    if (document.fullscreenElement) { document.exitFullscreen().catch(function () {}); return; }
    if (root.requestFullscreen) root.requestFullscreen().catch(function () {});
  }

  /* ---------------- Keyboard ---------------- */
  function isTypingTarget(el) {
    if (!el || el === document.body) return false;
    if (el.isContentEditable) return true;
    return !!el.closest("input, textarea, select, [contenteditable], [data-keys-local]");
  }
  function isActivatable(el) {
    return !!(el && el.closest && el.closest("button, a[href], summary, [role='button'], [role='tab'], [role='radio'], [role='slider']"));
  }
  document.addEventListener("keydown", function (e) {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if (document.querySelector("dialog[open]")) return; // the dialog handles its own keys (Esc)
    var t = e.target;
    if (isTypingTarget(t)) return;
    var k = e.key;

    if (k === "?" ) { e.preventDefault(); openHelp(); return; }
    if (k === "p" || k === "P") { e.preventDefault(); togglePresenter(); return; }
    if (k === "l" || k === "L") { e.preventDefault(); cycleLang(); return; }
    if (k === "t" || k === "T") { e.preventDefault(); cycleTheme(); return; }

    if (!presenting) return;
    switch (k) {
      case "ArrowRight": case "PageDown":
        if (k === "ArrowRight" && t.closest && t.closest("[role='tablist'], [role='radiogroup']")) return;
        e.preventDefault(); go(current + 1); break;
      case " ": case "Spacebar":
        if (isActivatable(t)) return;
        e.preventDefault(); go(current + (e.shiftKey ? -1 : 1)); break;
      case "ArrowLeft": case "PageUp":
        if (k === "ArrowLeft" && t.closest && t.closest("[role='tablist'], [role='radiogroup']")) return;
        e.preventDefault(); go(current - 1); break;
      case "Home": e.preventDefault(); go(0); break;
      case "End": e.preventDefault(); go(slides.length - 1); break;
      case "f": case "F": e.preventDefault(); toggleFullscreen(); break;
      case "r": case "R": e.preventDefault(); resetTimer(); break;
      case "Escape": e.preventDefault(); stopPresenter(); break;
    }
  });

  /* ---------------- Init ---------------- */
  function init() {
    slides = $$("main > section.slide");
    if (!slides.length) return;
    buildRail();
    indexReveals();
    enhanceCopyButtons();
    var start = 0;
    if (location.hash) {
      var idx = slides.findIndex(function (s) { return "#" + s.id === location.hash; });
      if (idx >= 0) start = idx;
    }
    current = start;
    markActive(start, false);
    trackActive();
    progressFallback();
    revealFallback();
    window.addEventListener("hashchange", function () {
      var idx = slides.findIndex(function (s) { return "#" + s.id === location.hash; });
      if (idx >= 0 && presenting) go(idx);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  // Small public API for other scripts (read-only usage).
  window.Deck = {
    go: function (i) { go(i); },
    current: function () { return current; },
    isPresenting: function () { return presenting; },
    lang: function () { return root.getAttribute("data-lang"); }
  };
})();
