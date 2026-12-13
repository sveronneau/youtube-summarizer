/* =========================================================================
   intro.js — slides 01–06 interactions (classic script, no innerHTML)
   - 02: hint toggle revealing the three questions
   - 04: interactive "why me" timeline (era buttons + range scrubber)
   - 06: lane filter (PROMPT / BUILD / SHIP) + local poll 1
         localStorage: pbs.poll1 = "1".."5" (your pick),
                       pbs.poll1.tally = JSON [n1..n5] (room tally)
   Owner: shell.
   ========================================================================= */
(function () {
  "use strict";

  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function lang() { return document.documentElement.getAttribute("data-lang") || "both"; }
  function t(fr, en) { var l = lang(); return l === "fr" ? fr : l === "en" ? en : fr + " / " + en; }
  function store(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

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
          var l = lang() === "en" ? "en" : "fr";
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

  /* ---------- 06: poll 1 ---------- */
  var KEY = "pbs.poll1";
  var TALLY = "pbs.poll1.tally";
  var NAMES = [
    ["Tout dans Google Cloud", "All-in on Google Cloud"],
    ["En local + API Gemini", "Local + Gemini API"],
    ["Tout en local + Gemma 4", "Fully local + Gemma 4"],
    ["SaaS à fond", "Full SaaS"],
    ["Pourquoi coder?", "Why build it?"]
  ];
  function readTally() {
    var raw = read(TALLY), arr = null;
    try { arr = JSON.parse(raw); } catch (e) { arr = null; }
    if (!Array.isArray(arr) || arr.length !== 5) arr = [0, 0, 0, 0, 0];
    return arr.map(function (n) { n = Math.floor(Number(n)); return isFinite(n) && n > 0 ? Math.min(n, 9999) : 0; });
  }
  function initPoll() {
    var form = document.querySelector("[data-poll]");
    if (!form) return;
    var results = form.querySelector("[data-poll-results]");
    var barsEl = form.querySelector("[data-poll-bars]");
    var statusEl = form.querySelector("[data-poll-status]");
    var radios = $$('input[type="radio"]', form);
    var tally = readTally();
    var mine = read(KEY);
    var bars = [];

    form.addEventListener("submit", function (e) { e.preventDefault(); });

    function mk(tag, cls, text) {
      var el = document.createElement(tag);
      if (cls) el.className = cls;
      if (text != null) el.textContent = text;
      return el;
    }
    function build() {
      barsEl.replaceChildren();
      bars = NAMES.map(function (nm, i) {
        var li = mk("li", "poll__bar slide--way" + (i + 1));
        var name = mk("span", "poll__bar-name");
        var fr = mk("span", null, "Façon " + (i + 1)); fr.lang = "fr";
        var en = mk("span", null, "Way " + (i + 1)); en.lang = "en";
        name.append(fr, en);
        name.classList.add("bi-stack");
        name.title = nm[0] + " / " + nm[1];
        var track = mk("span", "poll__bar-track");
        track.setAttribute("aria-hidden", "true");
        track.append(mk("span", "poll__bar-fill"));
        var count = mk("span", "poll__bar-count");
        var btns = mk("span", "poll__bar-btns");
        var minus = mk("button", "poll__step", "−");
        minus.type = "button";
        minus.setAttribute("aria-label", "−1 · " + nm[0] + " / " + nm[1]);
        var plus = mk("button", "poll__step", "+");
        plus.type = "button";
        plus.setAttribute("aria-label", "+1 · " + nm[0] + " / " + nm[1]);
        minus.addEventListener("click", function () { bump(i, -1); });
        plus.addEventListener("click", function () { bump(i, 1); });
        btns.append(minus, plus);
        li.append(name, track, count, btns);
        barsEl.append(li);
        return { li: li, count: count };
      });
    }
    function render(announce) {
      var total = tally.reduce(function (a, b) { return a + b; }, 0);
      var max = Math.max.apply(null, tally.concat([1]));
      bars.forEach(function (b, i) {
        var n = tally[i];
        var pct = total ? Math.round((n / total) * 100) : 0;
        b.li.style.setProperty("--v", String(n / max));
        b.count.textContent = n + " · " + pct + " %";
        b.li.classList.toggle("is-mine", mine === String(i + 1));
      });
      radios.forEach(function (r) { r.checked = r.value === mine; });
      results.hidden = !(mine || total);
      if (announce && statusEl) statusEl.textContent = announce;
    }
    function save() { store(TALLY, JSON.stringify(tally)); }
    function bump(i, d) {
      tally[i] = Math.max(0, tally[i] + d);
      save();
      render(t("Façon " + (i + 1) + " : " + tally[i], "Way " + (i + 1) + ": " + tally[i]));
    }

    radios.forEach(function (r) {
      r.addEventListener("change", function () {
        if (!r.checked) return;
        var prev = mine;
        if (prev === r.value) return;
        if (prev && tally[Number(prev) - 1] > 0) tally[Number(prev) - 1] -= 1;
        tally[Number(r.value) - 1] += 1;
        mine = r.value;
        store(KEY, mine);
        save();
        render(t("Vote enregistré : façon " + mine, "Vote saved: way " + mine));
      });
    });
    var reset = form.querySelector("[data-poll-reset]");
    if (reset) reset.addEventListener("click", function () {
      tally = [0, 0, 0, 0, 0];
      mine = null;
      store(KEY, null);
      store(TALLY, null);
      render(t("Sondage réinitialisé", "Poll reset"));
    });
    window.addEventListener("storage", function (e) {
      if (e.key === KEY || e.key === TALLY) { tally = readTally(); mine = read(KEY); render(); }
    });
    build();
    render();
  }

  function init() { initHint(); initEras(); initLaneFilter(); initPoll(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
