/* finale.js — slides 25–28 behaviour (owner: finale).
 * Poll round two (localStorage only; compares with poll 1 stored by shell as `pbs.poll1`),
 * Prompt → Build → Ship wizard (slide 27), snow pause control (slide 28).
 * DOM built with createElement/textContent only (no HTML-string sinks). Classic script.
 */
(function () {
  'use strict';

  var KEY1 = 'pbs.poll1';
  var KEY2 = 'pbs.poll2';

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
    f.appendChild(a); f.appendChild(b);
    return f;
  }
  function clear(node) { node.replaceChildren(); }
  function store(key, val) {
    try {
      if (val === null) window.localStorage.removeItem(key);
      else window.localStorage.setItem(key, val);
    } catch (e) { /* storage unavailable (privacy mode / file:// policy): keep in-memory only */ }
  }
  function read(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }
  function validWay(v) { return /^[1-5]$/.test(v || '') ? v : null; }

  /* ---------- poll round two (slide 25) ---------- */
  function initPoll() {
    var root = document.querySelector('[data-poll2]');
    if (!root) return;
    var out = root.querySelector('[data-poll2-result]');
    var reset = root.querySelector('[data-poll2-reset]');
    var radios = root.querySelectorAll('input[name="poll2"]');
    var memory = validWay(read(KEY2));

    function roundBox(labelFr, labelEn, n) {
      var box = el('div', 'poll2__round' + (n ? ' fin-way' + n : ' is-empty'));
      var lab = el('span', 'poll2__rlabel'); lab.appendChild(bi(labelFr, labelEn));
      box.appendChild(lab);
      var num = el('span', 'fin-num', { 'aria-hidden': 'true' }); num.textContent = n || '?';
      box.appendChild(num);
      var t = el('span', 'poll2__rname');
      if (n) { var tt = title(Number(n)); t.appendChild(bi('Façon ' + n + ' · ' + tt.fr, 'Way ' + n + ' · ' + tt.en)); }
      else t.appendChild(bi('Pas de vote', 'No vote'));
      box.appendChild(t);
      return box;
    }

    function renderResult() {
      var v2 = memory;
      var v1 = validWay(read(KEY1));
      clear(out);
      reset.hidden = !v2;
      root.classList.toggle('has-vote', !!v2);
      if (!v2) {
        var hint = el('p', 'poll2__hint');
        hint.appendChild(bi('Choisissez une façon pour comparer avec votre vote du 1er tour.', 'Pick a way to compare with your round-one vote.'));
        out.appendChild(hint);
        return;
      }
      var cmp = el('div', 'poll2__compare');
      cmp.appendChild(roundBox('Tour 1', 'Round 1', v1));
      var arrow = el('span', 'poll2__arrow', { 'aria-hidden': 'true' }); arrow.textContent = '→';
      cmp.appendChild(arrow);
      cmp.appendChild(roundBox('Tour 2', 'Round 2', v2));
      out.appendChild(cmp);

      var verdict = el('p', 'poll2__verdict');
      if (!v1) {
        verdict.classList.add('is-none');
        verdict.appendChild(bi('Pas de vote au 1er tour. ', 'No round-one vote. '));
        var a = el('a', null, { href: '#s06' });
        a.appendChild(bi('Voter à la diapo 6', 'Vote on slide 6'));
        verdict.appendChild(a);
      } else if (v1 === v2) {
        verdict.classList.add('is-same');
        verdict.appendChild(bi('Même choix : fidèle au poste! 🎯', 'Same pick: sticking with it! 🎯'));
      } else {
        verdict.classList.add('is-changed');
        verdict.appendChild(bi('Vous avez changé d\u2019avis! 🔄', 'You changed your mind! 🔄'));
      }
      out.appendChild(verdict);
    }

    radios.forEach(function (r) {
      if (r.value === memory) r.checked = true;
      r.addEventListener('change', function () {
        if (!r.checked) return;
        memory = r.value;
        store(KEY2, memory);
        renderResult();
      });
    });
    reset.addEventListener('click', function () {
      memory = null;
      store(KEY2, null);
      radios.forEach(function (r) { r.checked = false; });
      renderResult();
      if (radios[0]) radios[0].focus();
    });
    /* poll 1 may change while the page is open (slide 6): refresh when we come back */
    document.addEventListener('deck:slidechange', function (e) {
      if (e.detail && e.detail.id === 's25') renderResult();
    });
    root.addEventListener('pointerenter', renderResult);
    window.addEventListener('storage', function (e) { if (e.key === KEY1 || e.key === KEY2) { memory = validWay(read(KEY2)); renderResult(); } });
    renderResult();
  }

  /* ---------- Prompt → Build → Ship wizard (slide 27) ---------- */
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
        var q = root.querySelector('#s27-q' + n);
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

  /* ---------- snow (slide 28) ---------- */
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

  function init() { initPoll(); initWizard(); initSnow(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
