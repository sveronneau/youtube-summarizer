/* scorecard.js — shared "Le pointage / The scorecard" component (owner: finale).
 * Renders every <div class="scorecard" data-upto="1..5" [data-interactive]> into an
 * accessible <table> (caption, th scope) built with createElement/textContent only.
 * Data: DECK.md slide 25 (+ lanes/stack from slide 6 for row details).
 * Classic script (no modules) so it works from file://.
 * Modern Web Guidance: responsive-table (region + tabindex wrapper, sticky headers,
 * container-query stacked layout), sortable-table (button in th, aria-sort on th,
 * invoker commands with click fallback, move existing rows, single role=status).
 */
(function () {
  'use strict';

  /* ---------- data (DECK.md slide 25 + slide 6) ---------- */
  var COLS = [
    { key: 'runs', fr: 'Où ça roule', en: 'Runs on' },
    { key: 'wifi', fr: 'Wi-Fi requis', en: 'Wi-Fi needed', sort: true },
    { key: 'sees', fr: 'Voit la vidéo?', en: 'Sees the video?', sort: true },
    { key: 'codes', fr: 'Qui code?', en: 'Who codes?', sort: true },
    { key: 'cost', fr: 'Coût', en: 'Cost', sort: true },
    { key: 'best', fr: 'Idéal pour', en: 'Best for' }
  ];

  /* rank = sort value (low → high); tone = visual indicator (yes | no | partial | info) */
  var WAYS = [
    {
      n: 1, name: 'Google Cloud', lanes: ['ship'],
      title: { fr: 'Tout dans Google Cloud', en: 'All-in on Google Cloud' },
      stack: 'Cloud Shell Editor · Cloud Run · Gemini',
      cells: {
        runs: { fr: 'Cloud Run', en: 'Cloud Run', tone: 'info' },
        wifi: { fr: 'Oui', en: 'Yes', rank: 1, tone: 'no' },
        sees: { fr: 'Oui', en: 'Yes', note: { fr: 'Selon le code', en: 'Depends on code' }, rank: 0, tone: 'yes' },
        codes: { fr: 'Vous', en: 'You', rank: 3, tone: 'info' },
        cost: { fr: 'Facturation GCP', en: 'GCP billing', rank: 3, tone: 'info' },
        best: { fr: 'Livrer', en: 'Shipping', tone: 'info' }
      },
      tags: { wifi: true, code: true, sees: true, cloudrun: true }
    },
    {
      n: 2, name: 'Antigravity + API', lanes: ['build'],
      title: { fr: 'En local + API Gemini', en: 'Local + Gemini API' },
      stack: 'Antigravity · FastAPI · Gemini API',
      cells: {
        runs: { fr: 'Machine + API', en: 'Machine + API', tone: 'info' },
        wifi: { fr: 'Oui', en: 'Yes', rank: 1, tone: 'no' },
        sees: { fr: 'Si muet', en: 'If silent', rank: 1, tone: 'partial' },
        codes: { fr: 'L\u2019agent', en: 'The agent', rank: 2, tone: 'info' },
        cost: { fr: 'À l\u2019usage', en: 'Pay per use', rank: 2, tone: 'info' },
        best: { fr: 'Itérer', en: 'Iterating', tone: 'info' }
      },
      tags: { wifi: true, code: false, sees: false, cloudrun: false }
    },
    {
      n: 3, name: 'Antigravity + Gemma 4', lanes: ['build'],
      title: { fr: 'Tout en local + Gemma 4', en: 'Fully local + Gemma 4' },
      stack: 'Antigravity · FastAPI · Lemonade · Gemma 4',
      cells: {
        runs: { fr: 'Machine', en: 'Machine', tone: 'info' },
        wifi: { fr: 'Non', en: 'No', rank: 0, tone: 'yes' },
        sees: { fr: 'Si muet', en: 'If silent', rank: 1, tone: 'partial' },
        codes: { fr: 'L\u2019agent', en: 'The agent', rank: 2, tone: 'info' },
        cost: { fr: 'Votre RAM', en: 'Your RAM', rank: 1, tone: 'info' },
        best: { fr: 'Confidentialité', en: 'Privacy', tone: 'info' }
      },
      tags: { wifi: false, code: false, sees: false, cloudrun: false }
    },
    {
      n: 4, name: 'AI Studio', lanes: ['prompt', 'ship'],
      title: { fr: 'SaaS à fond. Let\u2019s go!', en: 'Full SaaS. Let\u2019s go!' },
      stack: 'AI Studio · Build · Publish',
      cells: {
        runs: { fr: 'Cloud Run', en: 'Cloud Run', tone: 'info' },
        wifi: { fr: 'Oui', en: 'Yes', rank: 1, tone: 'no' },
        sees: { fr: 'Oui', en: 'Yes', rank: 0, tone: 'yes' },
        codes: { fr: 'AI Studio', en: 'AI Studio', rank: 1, tone: 'info' },
        cost: { fr: 'Starter Tier*', en: 'Starter Tier*', rank: 1, tone: 'info' },
        best: { fr: 'Prototyper', en: 'Prototyping', tone: 'info' }
      },
      tags: { wifi: true, code: false, sees: true, cloudrun: true }
    },
    {
      n: 5, name: 'Gemini Notebook', lanes: ['prompt'],
      title: { fr: 'Pourquoi coder, au fond?', en: 'Why build it at all?' },
      stack: 'Gemini Notebook',
      cells: {
        runs: { fr: 'SaaS Google', en: 'SaaS Google', tone: 'info' },
        wifi: { fr: 'Oui', en: 'Yes', rank: 1, tone: 'no' },
        sees: { fr: 'Non', en: 'No', rank: 2, tone: 'no' },
        codes: { fr: 'Personne', en: 'Nobody', rank: 0, tone: 'info' },
        cost: { fr: 'Gratuit*', en: 'Free*', rank: 0, tone: 'info' },
        best: { fr: 'Apprendre', en: 'Learning', tone: 'info' }
      },
      tags: { wifi: true, code: false, sees: false, cloudrun: false }
    }
  ];

  var FILTERS = [
    { key: 'nowifi', fr: 'Sans Wi-Fi', en: 'No Wi-Fi needed', test: function (w) { return !w.tags.wifi; } },
    { key: 'nocode', fr: 'Je ne code pas', en: 'I don\u2019t write the code', test: function (w) { return !w.tags.code; } },
    { key: 'sees', fr: 'Voit la vidéo', en: 'Sees the video', test: function (w) { return w.tags.sees; } },
    { key: 'cloudrun', fr: 'Sur Cloud Run', en: 'On Cloud Run', test: function (w) { return w.tags.cloudrun; } }
  ];

  var LANE_LABEL = { prompt: 'PROMPT', build: 'BUILD', ship: 'SHIP' };

  /* ---------- helpers ---------- */
  function el(tag, cls, attrs) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (attrs) for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) e.setAttribute(k, attrs[k]);
    return e;
  }
  /* Bilingual text: two sibling spans, English first (or a single text node when identical). */
  function bi(fr, en) {
    if (fr === en) return document.createTextNode(en);
    var f = document.createDocumentFragment();
    var a = el('span', null, { lang: 'fr' }); a.textContent = fr;
    var b = el('span', null, { lang: 'en' }); b.textContent = en;
    f.appendChild(b); f.appendChild(a);
    return f;
  }
  function biSep(fr, en) { /* wrapper: CSS adds a " / " separator when both languages are shown */
    var s = el('span', 'sc-bi'); s.appendChild(bi(fr, en)); return s;
  }
  function vh(fr, en) {
    var s = el('span', 'visually-hidden'); s.appendChild(bi(fr, en)); return s;
  }
  function lanePill(l) {
    var s = el('span', 'lane lane--' + l); s.textContent = LANE_LABEL[l]; return s;
  }
  function clear(node) { node.replaceChildren(); }

  var uid = 0;
  var hasInvokers = typeof HTMLButtonElement !== 'undefined' && 'commandForElement' in HTMLButtonElement.prototype;

  /* ---------- render ---------- */
  function render(host) {
    if (host.dataset.scRendered) return;
    host.dataset.scRendered = '1';
    uid += 1;
    var id = 'sc' + uid;
    var upto = Math.max(1, Math.min(5, parseInt(host.dataset.upto || '5', 10) || 5));
    var interactive = host.hasAttribute('data-interactive');
    host.classList.add(interactive ? 'scorecard--interactive' : 'scorecard--running');
    clear(host);

    /* progress dots (running scorecards) */
    if (!interactive) {
      var prog = el('ol', 'sc-progress', { 'aria-label': 'Ways / Façons' });
      WAYS.forEach(function (w) {
        var li = el('li', 'sc-progress__dot sc-way' + w.n + (w.n <= upto ? ' is-done' : '') + (w.n === upto ? ' is-current' : ''));
        var num = el('span', null, { 'aria-hidden': 'true' }); num.textContent = String(w.n);
        li.appendChild(num);
        li.appendChild(vh('Façon ' + w.n + (w.n <= upto ? ' : remplie' : ' : à venir'), 'Way ' + w.n + (w.n <= upto ? ': filled in' : ': coming up')));
        prog.appendChild(li);
      });
      host.appendChild(prog);
    }

    var controls;
    if (interactive) {
      controls = el('div', 'sc-controls');
      var grp = el('div', 'sc-filters', { role: 'group', 'aria-labelledby': id + '-flabel' });
      var gl = el('span', 'sc-filters__label', { id: id + '-flabel' });
      gl.appendChild(bi('Filtrer :', 'Filter:'));
      grp.appendChild(gl);
      FILTERS.forEach(function (f) {
        var b = el('button', 'sc-chip', { type: 'button', 'aria-pressed': 'false', 'data-filter': f.key });
        b.appendChild(el('span', 'sc-chip__tick', { 'aria-hidden': 'true' }));
        b.appendChild(bi(f.fr, f.en));
        grp.appendChild(b);
      });
      var reset = el('button', 'sc-chip sc-chip--reset', { type: 'button', 'data-reset': '' });
      reset.appendChild(bi('Tout afficher', 'Show all'));
      grp.appendChild(reset);
      controls.appendChild(grp);
      var tip = el('p', 'sc-tip');
      tip.appendChild(bi('Astuce : triez par colonne, ou choisissez une façon pour sa fiche.', 'Tip: sort by column, or pick a way to see its profile.'));
      controls.appendChild(tip);
      host.appendChild(controls);
    }

    var wrap = el('div', 'sc-wrap', { role: 'region', tabindex: '0', 'aria-labelledby': id + '-cap' });
    var tableId = id + '-table';
    var table = el('table', 'sc-table', { id: tableId });
    var cap = el('caption', 'sc-caption', { id: id + '-cap' });
    cap.appendChild(bi('Le pointage', 'The scorecard'));
    if (upto < 5 || !interactive) {
      var capSub = el('span', 'sc-caption__sub');
      capSub.appendChild(bi(' · Façon ' + upto + ' sur 5', ' · Way ' + upto + ' of 5'));
      cap.appendChild(capSub);
    }
    table.appendChild(cap);

    function sortButton(key, fr, en) {
      var b = el('button', 'sc-sort', { type: 'button', 'data-sort': key, 'aria-description': 'Sortable / Triable' });
      if (hasInvokers) { b.setAttribute('commandfor', tableId); b.setAttribute('command', '--sort'); }
      b.appendChild(bi(fr, en));
      var icon = el('span', 'sc-sort__icon', { 'aria-hidden': 'true' });
      b.appendChild(icon);
      return b;
    }

    var thead = el('thead');
    var hr = el('tr');
    var th0 = el('th', 'sc-th sc-th--way', { scope: 'col' });
    if (interactive) {
      th0.appendChild(sortButton('n', 'Approche', 'Way'));
      th0.setAttribute('aria-sort', 'ascending');
    } else {
      th0.appendChild(bi('Approche', 'Way'));
    }
    hr.appendChild(th0);
    COLS.forEach(function (c) {
      var th = el('th', 'sc-th', { scope: 'col', 'data-col-key': c.key });
      if (interactive && c.sort) th.appendChild(sortButton(c.key, c.fr, c.en));
      else th.appendChild(bi(c.fr, c.en));
      hr.appendChild(th);
    });
    thead.appendChild(hr);
    table.appendChild(thead);

    var tbody = el('tbody');
    WAYS.forEach(function (w) {
      var pending = w.n > upto;
      var tr = el('tr', 'sc-row sc-way' + w.n + (pending ? ' is-pending' : '') + (!pending && !interactive && w.n === upto ? ' is-new' : ''), { 'data-way': String(w.n) });
      var th = el('th', 'sc-rowh', { scope: 'row' });
      var badge = el('span', 'sc-num', { 'aria-hidden': 'true' }); badge.textContent = String(w.n);
      var label = el('span', 'sc-name');
      label.appendChild(vh('Façon ' + w.n + ' : ', 'Way ' + w.n + ': '));
      label.appendChild(document.createTextNode(w.name));
      if (interactive) {
        var rb = el('button', 'sc-rowbtn', { type: 'button', 'aria-pressed': 'false', 'aria-controls': id + '-details' });
        rb.appendChild(badge); rb.appendChild(label);
        th.appendChild(rb);
      } else {
        th.appendChild(badge); th.appendChild(label);
      }
      var miss = el('span', 'visually-hidden sc-miss');
      miss.appendChild(bi(' (ne correspond pas aux filtres)', ' (doesn\u2019t match the filters)'));
      miss.hidden = true;
      th.appendChild(miss);
      tr.appendChild(th);

      COLS.forEach(function (c, ci) {
        var d = w.cells[c.key];
        var td = el('td', 'sc-cell', { 'data-label-fr': c.fr, 'data-label-en': c.en });
        td.style.setProperty('--i', String(ci)); /* stagger index for the "just filled" animation */
        if (pending) {
          td.classList.add('sc-cell--pending');
          var dash = el('span', 'sc-blank', { 'aria-hidden': 'true' }); dash.textContent = '?';
          td.appendChild(dash);
          td.appendChild(vh('À venir', 'Coming up'));
        } else {
          if (d.rank !== undefined) td.setAttribute('data-value', String(d.rank));
          td.classList.add('tone-' + d.tone);
          if (d.tone !== 'info') td.appendChild(el('span', 'sc-dot', { 'aria-hidden': 'true' }));
          td.appendChild(biSep(d.fr, d.en));
          if (d.note) {
            var note = el('small', 'sc-note');
            note.appendChild(bi('(' + d.note.fr + ')', '(' + d.note.en + ')'));
            td.appendChild(note);
          }
        }
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    wrap.appendChild(table);
    host.appendChild(wrap);

    var foot = el('p', 'sc-footnote');
    foot.appendChild(bi('* Offres, prix et limites susceptibles de changer.', '* Offers, prices, and limits may change.'));
    host.appendChild(foot);

    /* column + row crosshair highlight (hover / keyboard focus) */
    function setCol(target) {
      var cell = target && target.closest ? target.closest('td, th') : null;
      if (!cell || !table.contains(cell) || cell.parentNode.parentNode === table.tHead && cell.cellIndex === 0) { table.removeAttribute('data-col'); return; }
      table.setAttribute('data-col', String(cell.cellIndex + 1));
    }
    table.addEventListener('pointerover', function (e) { setCol(e.target); });
    table.addEventListener('pointerleave', function () { table.removeAttribute('data-col'); });
    table.addEventListener('focusin', function (e) { setCol(e.target); });
    table.addEventListener('focusout', function () { table.removeAttribute('data-col'); });

    if (!interactive) return;

    /* live status (one message per action; visually hidden, not display:none) */
    var status = el('p', 'visually-hidden', { role: 'status' });
    host.appendChild(status);
    function say(fr, en) { clear(status); status.appendChild(bi(fr, en)); }

    /* details panel */
    var details = el('div', 'sc-details', { id: id + '-details' });
    host.insertBefore(details, foot);
    function showDetails(w) {
      clear(details);
      details.className = 'sc-details sc-way' + w.n + ' is-on';
      var h = el('p', 'sc-details__title');
      var num = el('span', 'sc-num', { 'aria-hidden': 'true' }); num.textContent = String(w.n);
      h.appendChild(num);
      h.appendChild(biSep(w.title.fr, w.title.en));
      details.appendChild(h);
      var lanes = el('p', 'sc-details__lanes');
      w.lanes.forEach(function (l) { lanes.appendChild(lanePill(l)); lanes.appendChild(document.createTextNode(' ')); });
      var stack = el('span', 'sc-details__stack'); stack.textContent = w.stack;
      lanes.appendChild(stack);
      details.appendChild(lanes);
      var dl = el('dl', 'sc-details__grid');
      COLS.forEach(function (c) {
        var d = w.cells[c.key];
        var box = el('div', 'sc-details__item tone-' + d.tone);
        var dt = el('dt'); dt.appendChild(bi(c.fr, c.en));
        var dd = el('dd');
        if (d.tone !== 'info') dd.appendChild(el('span', 'sc-dot', { 'aria-hidden': 'true' }));
        dd.appendChild(biSep(d.fr, d.en));
        if (d.note) { var nn = el('small', 'sc-note'); nn.appendChild(bi('(' + d.note.fr + ')', '(' + d.note.en + ')')); dd.appendChild(nn); }
        box.appendChild(dt); box.appendChild(dd); dl.appendChild(box);
      });
      details.appendChild(dl);
    }
    function hint() {
      clear(details);
      details.className = 'sc-details';
      var p = el('p', 'sc-details__hint');
      p.appendChild(bi('Choisissez une façon dans le tableau pour voir sa fiche.', 'Pick a way in the table to see its profile.'));
      details.appendChild(p);
    }
    hint();

    tbody.addEventListener('click', function (e) {
      var b = e.target.closest('.sc-rowbtn');
      if (!b) return;
      var on = b.getAttribute('aria-pressed') !== 'true';
      tbody.querySelectorAll('.sc-rowbtn').forEach(function (x) {
        x.setAttribute('aria-pressed', 'false');
        x.closest('tr').classList.remove('is-selected');
      });
      if (on) {
        b.setAttribute('aria-pressed', 'true');
        var tr = b.closest('tr'); tr.classList.add('is-selected');
        var w = WAYS[parseInt(tr.dataset.way, 10) - 1];
        showDetails(w);
        say('Fiche affichée : façon ' + w.n + ', ' + w.name, 'Showing profile: way ' + w.n + ', ' + w.name);
      } else { hint(); }
    });

    /* filters */
    var active = {};
    function applyFilters() {
      var count = 0;
      Array.prototype.forEach.call(tbody.rows, function (tr) {
        var w = WAYS[parseInt(tr.dataset.way, 10) - 1];
        var ok = FILTERS.every(function (f) { return !active[f.key] || f.test(w); });
        tr.classList.toggle('is-dimmed', !ok);
        tr.querySelector('.sc-miss').hidden = ok;
        if (ok) count += 1;
      });
      host.classList.toggle('has-filter', Object.keys(active).some(function (k) { return active[k]; }));
      say(count + ' façon' + (count > 1 ? 's' : '') + ' sur 5 correspond' + (count > 1 ? 'ent' : ''),
          count + ' of 5 way' + (count === 1 ? '' : 's') + ' match' + (count === 1 ? 'es' : ''));
    }
    controls.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (b.hasAttribute('data-reset')) {
        active = {};
        controls.querySelectorAll('[data-filter]').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
      } else {
        var k = b.dataset.filter;
        active[k] = b.getAttribute('aria-pressed') !== 'true';
        b.setAttribute('aria-pressed', String(active[k]));
      }
      applyFilters();
    });

    /* sorting (MWG sortable-table) */
    function langText(node, lang) {
      var s = node.querySelector('[lang="' + lang + '"]');
      return (s ? s.textContent : node.textContent).trim();
    }
    function sortBy(button) {
      var th = button.closest('th');
      var dir = th.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending';
      Array.prototype.forEach.call(table.tHead.rows[0].cells, function (h) { h.removeAttribute('aria-sort'); });
      th.setAttribute('aria-sort', dir);
      var idx = th.cellIndex;
      var f = dir === 'ascending' ? 1 : -1;
      var rows = Array.prototype.slice.call(tbody.rows).map(function (r) {
        return { r: r, n: Number(r.dataset.way), v: idx === 0 ? Number(r.dataset.way) : Number(r.cells[idx].dataset.value) };
      });
      rows.sort(function (a, b) { return f * (a.v - b.v) || a.n - b.n; }); /* ties keep way order */
      rows.forEach(function (o) {
        if (typeof tbody.moveBefore === 'function') tbody.moveBefore(o.r, null);
        else tbody.appendChild(o.r);
      });
      say('Trié par ' + langText(button, 'fr') + (dir === 'ascending' ? ', croissant' : ', décroissant'),
          'Sorted by ' + langText(button, 'en') + ', ' + dir);
    }
    if (hasInvokers) {
      table.addEventListener('command', function (e) {
        if (e.command === '--sort' && e.source) sortBy(e.source);
      });
    } else {
      table.tHead.querySelectorAll('.sc-sort').forEach(function (b) {
        b.addEventListener('click', function () { sortBy(b); });
      });
    }
  }

  function init() {
    document.querySelectorAll('.scorecard').forEach(render);
  }

  window.PBSScorecard = { ways: WAYS, cols: COLS, render: render, init: init };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
