/* finale.js — slides 25–27 behaviour (owner: finale).
 * Prompt → Build → Ship wizard (slide 26), snow pause control (slide 27).
 * DOM built with createElement/textContent only (no HTML-string sinks). Classic script.
 */
(function () {
  'use strict';

  var FALLBACK_TITLES = {
    1: { fr: 'Tout dans Google Cloud', en: 'All-in on Google Cloud' },
    2: { fr: 'En local + API Gemini', en: 'Local + Gemini API' },
    3: { fr: 'Tout en local + Gemma 4', en: 'Fully local + Gemma 4' },
    4: { fr: 'SaaS à fond. Let\u2019s go!', en: 'Full SaaS. Let\u2019s go!' },
    5: { fr: 'Pourquoi coder, au fond?', en: 'Why build it at all?' }
  };
  function title(n) {
    var ways = window.PBSScorecard && window.PBSScorecard.ways;
    if (ways && ways[n - 1]) return ways[n - 1].title;
    return FALLBACK_TITLES[n];
  }

  /* ---------- helpers ---------- */
  function el(tag, cls, attrs) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (attrs) for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) e.setAttribute(k, attrs[k]);
    return e;
  }
  function bi(fr, en) {
    var f = document.createDocumentFragment();
    var a = el('span', null, { lang: 'fr' }); a.textContent = fr;
    var b = el('span', null, { lang: 'en' }); b.textContent = en;
    f.appendChild(b); f.appendChild(a);
    return f;
  }
  function clear(node) { node.replaceChildren(); }

  /* ---------- Prompt → Build → Ship wizard (slide 26) ---------- */
  function initWizard() {
    var root = document.querySelector('[data-wizard]');
    if (!root) return;
    root.hidden = false;
    var section = root.closest('section');
    section.classList.add('has-wizard');
    var steps = root.querySelectorAll('.wiz__step');
    var result = root.querySelector('[data-wiz-result]');
    var cards = result.querySelectorAll('[data-result]');
    var pathEl = result.querySelector('[data-wiz-path]');
    var rhead = result.querySelector('[data-wiz-rhead]');
    var stops = root.querySelectorAll('.wiz__stop');
    var back = root.querySelector('[data-wiz-back]');
    var restart = root.querySelector('[data-wiz-restart]');
    var status = root.querySelector('[data-wiz-status]');
    var quote = section.querySelector('[data-bon-quote]');
    var LANES = { 1: 'PROMPT', 2: 'BUILD', 3: 'SHIP' };
    var history = [];

    function say(fr, en) { clear(status); status.appendChild(bi(fr, en)); }
    function track(active) {
      stops.forEach(function (s) {
        var i = Number(s.dataset.stop);
        s.classList.toggle('is-done', i < active);
        s.classList.toggle('is-current', i === active);
      });
    }
    function showStep(n, focus) {
      steps.forEach(function (s) { s.hidden = s.dataset.step !== String(n); });
      result.hidden = true;
      root.classList.remove('is-result');
      if (quote) quote.classList.remove('is-lit');
      track(n);
      back.disabled = history.length === 0;
      if (focus) {
        var q = root.querySelector('#s26-q' + n);
        if (q) q.focus();
        say('Question ' + n + ' sur 3', 'Question ' + n + ' of 3');
      }
    }
    function showResult(way) {
      steps.forEach(function (s) { s.hidden = true; });
      cards.forEach(function (c) { c.hidden = c.dataset.result !== String(way); });
      clear(pathEl);
      history.forEach(function (h, i) {
        if (i) { var sep = el('span', 'wiz__sep', { 'aria-hidden': 'true' }); sep.textContent = '→'; pathEl.appendChild(sep); }
        var chip = el('span', 'wiz__chip wiz__chip--' + LANES[h.step].toLowerCase());
        var lane = el('b'); lane.textContent = LANES[h.step];
        chip.appendChild(lane);
        chip.appendChild(document.createTextNode(' '));
        chip.appendChild(bi(h.fr, h.en));
        pathEl.appendChild(chip);
      });
      result.hidden = false;
      root.classList.add('is-result');
      if (quote) quote.classList.add('is-lit');
      track(4);
      back.disabled = history.length === 0;
      rhead.focus();
      var t = title(way);
      say('Recommandation : façon ' + way + ', ' + t.fr, 'Our pick: way ' + way + ', ' + t.en);
    }

    root.addEventListener('click', function (e) {
      var ans = e.target.closest('.wiz__ans');
      if (!ans) return;
      var step = Number(ans.closest('.wiz__step').dataset.step);
      history.push({ step: step, fr: ans.dataset.choiceFr, en: ans.dataset.choiceEn });
      if (ans.dataset.go) showStep(Number(ans.dataset.go), true);
      else showResult(Number(ans.dataset.way));
    });
    back.addEventListener('click', function () {
      var last = history.pop();
      if (last) showStep(last.step, true);
    });
    restart.addEventListener('click', function () {
      history = [];
      showStep(1, true);
    });
    showStep(1, false);
  }

  /* ---------- snow (slide 27) ---------- */
  function initSnow() {
    var snow = document.querySelector('[data-snow]');
    var btn = document.querySelector('[data-snow-toggle]');
    if (!snow) return;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { snow.classList.toggle('is-offscreen', !en.isIntersecting); });
      }).observe(snow);
    }
    if (!btn) return;
    var label = btn.querySelector('[data-snow-label]');
    btn.addEventListener('click', function () {
      var paused = snow.classList.toggle('is-paused');
      clear(label);
      label.appendChild(paused ? bi('Relancer la neige', 'Restart the snow') : bi('Arrêter la neige', 'Stop the snow'));
    });
  }

  function init() { initWizard(); initSnow(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
