/* ways345.js — interactions for slides 15–24 (owner: ways345)
 * - Divider / "which one?" art: arm + play entrance when visible (IntersectionObserver).
 * - Slide 16 Lemonade log (illustrative): lines type in when visible; Replay button.
 * - Slide 19 style toggle demo: radio group swaps the illustrative summary panel.
 * - Slide 23 Audio Overview: decorative waveform with Pause/Play (WCAG 2.2.2).
 * Rules: classic script, DOM built with createElement/textContent only, reduced-motion aware.
 */
(function () {
  'use strict';

  var reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  var hasIO = 'IntersectionObserver' in window;

  function $all(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }

  function bi(fr, en) {
    var frag = document.createDocumentFragment();
    var a = document.createElement('span');
    a.lang = 'fr';
    a.textContent = fr;
    var b = document.createElement('span');
    b.lang = 'en';
    b.textContent = en;
    frag.append(a, b);
    return frag;
  }

  /* Re-trigger a CSS animation class (restart from the first frame). */
  function restart(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth; // force style flush so the animation restarts
    el.classList.add(cls);
  }

  /* ---------------------------------------------------------------- entrance art */
  function initArt() {
    var arts = $all('.w345-art');
    if (!hasIO || reduceMQ.matches) return; // static, fully visible
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting && e.intersectionRatio >= 0.3) {
          if (!e.target.classList.contains('w345-in')) restart(e.target, 'w345-in');
        } else if (!e.isIntersecting) {
          e.target.classList.remove('w345-in'); // replay next time the slide is shown
        }
      });
    }, { threshold: [0, 0.35] });
    arts.forEach(function (a) {
      a.classList.add('w345-armed');
      io.observe(a);
    });
  }

  /* ---------------------------------------------------------------- Lemonade log */
  function initLog() {
    $all('[data-w345-log]').forEach(function (log) {
      if (!hasIO || reduceMQ.matches) return; // all lines shown statically
      var replay = log.querySelector('[data-w345-replay]');
      var played = false;
      log.classList.add('w345-armed');
      if (replay) {
        replay.hidden = false;
        replay.addEventListener('click', function () {
          restart(log, 'is-playing');
        });
      }
      new IntersectionObserver(function (entries) {
        var e = entries[entries.length - 1];
        if (e.isIntersecting && !played) {
          played = true;
          restart(log, 'is-playing');
        } else if (!e.isIntersecting) {
          played = false; // play again when the slide comes back
        }
      }, { threshold: 0.4 }).observe(log);
    });
  }

  /* ---------------------------------------------------------------- style toggle (slide 19) */
  function initStyleDemo() {
    $all('[data-w345-style]').forEach(function (fig) {
      var radios = $all('input[type="radio"]', fig);
      var panels = $all('.w345-out__panel[data-variant]', fig);
      if (!radios.length || !panels.length) return;
      function show() {
        var cur = radios.filter(function (r) { return r.checked; })[0];
        var val = cur ? cur.value : panels[0].dataset.variant;
        panels.forEach(function (p) {
          p.hidden = p.dataset.variant !== val;
        });
      }
      radios.forEach(function (r) {
        r.addEventListener('change', show);
      });
      show();
    });
  }

  /* ---------------------------------------------------------------- Audio Overview (slide 23) */
  function initAudio() {
    $all('[data-w345-audio]').forEach(function (fig) {
      // Build decorative bars (aria-hidden container) with pseudo-random heights/speeds.
      var seed = 7;
      function rnd() {
        seed = (seed * 9301 + 49297) % 233280;
        return seed / 233280;
      }
      $all('[data-w345-wave]', fig).forEach(function (wave) {
        var n = parseInt(wave.dataset.w345Wave, 10) || 24;
        wave.textContent = '';
        for (var i = 0; i < n; i++) {
          var bar = document.createElement('i');
          var env = Math.sin((i / (n - 1)) * Math.PI); // louder in the middle
          bar.style.setProperty('--h', (0.25 + 0.75 * (0.35 + 0.65 * rnd()) * (0.5 + 0.5 * env)).toFixed(2));
          bar.style.setProperty('--d', (0.45 + rnd() * 0.7).toFixed(2) + 's');
          bar.style.setProperty('--dl', (-rnd()).toFixed(2) + 's');
          wave.append(bar);
        }
      });

      var btn = fig.querySelector('[data-w345-audio-toggle]');
      var label = fig.querySelector('[data-w345-audio-label]');
      function set(playing) {
        fig.classList.toggle('is-playing', playing);
        if (label) {
          label.textContent = '';
          label.append(playing ? bi('Pause', 'Pause') : bi('Lecture', 'Play'));
        }
      }
      if (btn) {
        btn.hidden = false;
        btn.addEventListener('click', function () {
          set(!fig.classList.contains('is-playing'));
        });
      }
      set(!reduceMQ.matches);
      if (reduceMQ.addEventListener) {
        reduceMQ.addEventListener('change', function () {
          if (reduceMQ.matches) set(false);
        });
      }
      if (hasIO) {
        new IntersectionObserver(function (entries) {
          fig.classList.toggle('is-offscreen', !entries[entries.length - 1].isIntersecting);
        }).observe(fig);
      }
    });
  }

  function init() {
    initArt();
    initLog();
    initStyleDemo();
    initAudio();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
