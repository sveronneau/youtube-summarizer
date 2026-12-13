/* ways12.js — slides 07–14 (Way 1 + Way 2) behaviour (owner: ways12)
 * - s08: interactive mock of the codelab app (illustrative only, never touches the network)
 * - s12: "decision" buttons that highlight the matching line in the FR + EN prompts
 * DOM only via createElement/textContent.
 */
(function () {
  'use strict';

  var reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');

  function bi(fr, en) {
    var frag = document.createDocumentFragment();
    var a = document.createElement('span');
    a.lang = 'fr';
    a.textContent = fr;
    var b = document.createElement('span');
    b.lang = 'en';
    b.textContent = en;
    frag.append(b, a);
    return frag;
  }

  /* ---------------- s08 · codelab mock ---------------- */
  function initMock() {
    var form = document.getElementById('s08-mock-form');
    if (!form) return;
    var out = document.getElementById('s08-mock-out');
    var status = document.getElementById('s08-mock-status');
    var url = document.getElementById('s08-url');
    var timers = [];

    var STAGES = [
      ['Flask reçoit le lien et le prompt', 'Flask receives the link and the prompt'],
      ['Gemini regarde la vidéo', 'Gemini watches the video'],
      ['Le résumé s’affiche dans la page', 'The summary shows up in the page']
    ];

    // Build the stage list once.
    var list = document.createElement('ol');
    list.className = 'w12-mock__stages';
    STAGES.forEach(function (s) {
      var li = document.createElement('li');
      li.append(bi(s[0], s[1]));
      list.append(li);
    });
    var note = document.createElement('p');
    note.className = 'w12-mock__note';
    note.append(
      bi(
        'Dans la vraie app, le résumé de Gemini apparaît ici.',
        'In the real app, Gemini’s summary appears here.'
      )
    );
    out.append(list, note);

    function clear() {
      timers.forEach(clearTimeout);
      timers = [];
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault(); // purely illustrative: no request is ever sent
      clear();
      var v = url.value.trim();
      if (v && !/(youtube\.com|youtu\.be)/i.test(v)) {
        url.setAttribute('aria-invalid', 'true');
        status.textContent = '';
        status.append(bi('Entrez un lien YouTube (youtube.com/watch?v=…).', 'Enter a YouTube link (youtube.com/watch?v=…).'));
        url.focus();
        return;
      }
      url.removeAttribute('aria-invalid');
      out.hidden = false;
      form.classList.remove('is-done');
      var items = list.querySelectorAll('li');
      items.forEach(function (li) {
        li.className = '';
      });
      var step = reduceMQ.matches ? 0 : 700;
      items.forEach(function (li, i) {
        timers.push(
          setTimeout(function () {
            if (i > 0) items[i - 1].className = 'is-done';
            li.className = 'is-active';
          }, step * i)
        );
      });
      timers.push(
        setTimeout(function () {
          items.forEach(function (li) {
            li.className = 'is-done';
          });
          form.classList.add('is-done');
          status.textContent = '';
          status.append(bi('Démonstration terminée (illustration).', 'Demo finished (illustration).'));
        }, step * items.length)
      );
    });

    url.addEventListener('input', function () {
      url.removeAttribute('aria-invalid');
    });
  }

  /* ---------------- s12 · prompt decisions ---------------- */
  function initDecisions() {
    document.querySelectorAll('[data-prompt-root]').forEach(function (root) {
      var buttons = root.querySelectorAll('.w12-decision');
      var lines = root.querySelectorAll('.w12-pl');
      function select(n) {
        root.classList.toggle('has-line', n !== null);
        buttons.forEach(function (b) {
          b.setAttribute('aria-pressed', String(b.dataset.line === n));
        });
        lines.forEach(function (l) {
          l.classList.toggle('is-hl', l.dataset.pl === n);
        });
      }
      buttons.forEach(function (b) {
        b.addEventListener('click', function () {
          select(b.getAttribute('aria-pressed') === 'true' ? null : b.dataset.line);
        });
      });
      root.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && root.classList.contains('has-line')) {
          select(null);
          e.stopPropagation();
        }
      });
    });
  }

  initMock();
  initDecisions();
})();
