/* =========================================================================
   intro.js — slides 01–06 interactions (classic script, no innerHTML)
   - 02: hint toggle revealing the three questions
   - 04: interactive "Why listen to me?" 3-act scrubber
   - 06: lane filter (PROMPT / BUILD / SHIP)
   Owner: shell.
   ========================================================================= */
(function () {
  "use strict";

  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function lang() { return document.documentElement.getAttribute("data-lang") || "both"; }
  function t(fr, en) { var l = lang(); return l === "fr" ? fr : l === "en" ? en : en + " / " + fr; }

  /* ---------- 02: hint ---------- */
  function initHint() {
    var btn = document.querySelector("[data-q-hint]");
    var list = document.querySelector("[data-q-list]");
    if (!btn || !list) return;
    list.hidden = true; // visible without JS
    btn.addEventListener("click", function () {
      var open = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", String(!open));
      list.hidden = open;
    });
  }

  /* ---------- 04: era timeline ---------- */
  function initEras() {
    var wrap = document.querySelector("[data-era-timeline]");
    if (!wrap) return;
    var eras = $$(".era", wrap);
    var range = wrap.querySelector("[data-era-range]");
    var scrub = wrap.querySelector("[data-era-scrub]");
    if (scrub) scrub.hidden = false;
    function select(i, fromRange) {
      i = Math.max(0, Math.min(eras.length - 1, i));
      eras.forEach(function (li, j) {
        li.classList.toggle("is-past", j <= i);
        var b = li.querySelector(".era__btn");
        if (b) b.setAttribute("aria-pressed", String(j === i));
      });
      wrap.style.setProperty("--era-p", String(eras.length > 1 ? i / (eras.length - 1) : 1));
      if (range && !fromRange) range.value = String(i);
      if (range) {
        var when = eras[i].querySelector(".era__when");
        var what = eras[i].querySelector(".era__what");
        var pick = function (el) {
          if (!el) return "";
          var l = lang() === "fr" ? "fr" : "en";
          var s = el.querySelector('[lang="' + l + '"]');
          return (s || el).textContent.trim();
        };
        range.setAttribute("aria-valuetext", pick(when) + " — " + pick(what));
      }
    }
    eras.forEach(function (li, i) {
      var b = li.querySelector(".era__btn");
      if (b) b.addEventListener("click", function () { select(i, false); });
    });
    if (range) range.addEventListener("input", function () { select(Number(range.value), true); });
    // Start the story at the beginning when the slide is shown in presenter mode.
    document.addEventListener("deck:slidechange", function (e) {
      if (e.detail && e.detail.id === "s04" && e.detail.presenting) select(0, false);
    });
    document.addEventListener("deck:langchange", function () { select(Number(range ? range.value : eras.length - 1), true); });
    select(eras.length - 1, false);
  }

  /* ---------- 06: lane filter ---------- */
  function initLaneFilter() {
    var group = document.querySelector("[data-lane-filter]");
    var list = document.querySelector("[data-ways]");
    if (!group || !list) return;
    group.hidden = false;
    var status = group.querySelector("[data-lane-status]");
    var ways = $$(".way", list);
    var buttons = $$("[data-lane]", group);
    function apply(laneName) {
      buttons.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-lane") === laneName)); });
      var n = 0;
      ways.forEach(function (w) {
        var match = laneName === "all" || (w.getAttribute("data-lanes") || "").split(" ").indexOf(laneName) >= 0;
        w.classList.toggle("is-match", match && laneName !== "all");
        if (match) n++;
      });
      list.classList.toggle("is-filtered", laneName !== "all");
      if (status) {
        status.textContent = laneName === "all"
          ? t("Les 5 façons", "All 5 ways")
          : t(n + " façon(s) dans la voie " + laneName.toUpperCase(), n + " way(s) in the " + laneName.toUpperCase() + " lane");
      }
    }
    buttons.forEach(function (b) {
      b.addEventListener("click", function () {
        var l = b.getAttribute("data-lane");
        apply(b.getAttribute("aria-pressed") === "true" && l !== "all" ? "all" : l);
      });
    });
  }

  function init() { initHint(); initEras(); initLaneFilter(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
