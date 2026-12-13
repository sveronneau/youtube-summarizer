/* diagram.js — shared pipeline / architecture step-through (owner: ways12)
 *
 * Markup (see CONTRACT.md):
 *   <figure class="diagram" data-diagram>
 *     <ol class="diagram__steps">
 *       <li data-step="1" data-nodes="form run"><span lang="fr">…</span><span lang="en">…</span></li> …
 *     </ol>
 *     <svg class="diagram__svg" viewBox="…" role="img" aria-labelledby="…">
 *       … <g class="dg-node" data-node="run">…</g> … <g class="dg-edge" data-edge="1">…</g> …
 *     </svg>
 *     <div class="diagram__controls"></div>   (optional; created if missing)
 *   </figure>
 *
 * Behaviour: ◀ / ▶ / play buttons step through the <li data-step> items in DOM order.
 * The current step's <li> and every [data-edge="<step>"] get .is-active; earlier ones get
 * .is-done. Optional data-nodes="a b" on an <li> also lights up [data-node="a"], [data-node="b"].
 * Step 0 = overview (nothing highlighted). Home/Esc = overview, End = last step (while focus is
 * in the controls). Autoplay is unavailable under prefers-reduced-motion, pauses when the figure
 * scrolls out of view, and stops at the last step.
 *
 * API: window.DeckDiagram.init(root?) · window.DeckDiagram.go(figure, index)
 * Event: figure dispatches bubbling "diagram:step" { detail: { index, step, total } }.
 * DOM is built only with createElement/textContent (CSP + security rules).
 */
(function () {
  'use strict';

  var PLAY_MS = 2600;
  var reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  var uid = 0;

  function el(tag, cls) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    return n;
  }

  /** Two sibling spans, lang="fr" + lang="en" (shell's CSS hides the inactive language). */
  function bi(fr, en) {
    var frag = document.createDocumentFragment();
    var a = el('span');
    a.lang = 'fr';
    a.textContent = fr;
    var b = el('span');
    b.lang = 'en';
    b.textContent = en;
    frag.append(a, b);
    return frag;
  }

  function makeButton(icon, fr, en, cls) {
    var btn = el('button', 'diagram__btn ' + cls);
    btn.type = 'button';
    var ic = el('span', 'diagram__icon');
    ic.setAttribute('aria-hidden', 'true');
    ic.textContent = icon;
    var lbl = el('span', 'diagram__btn-label');
    lbl.append(bi(fr, en));
    btn.append(ic, lbl);
    return btn;
  }

  function langText(li, lang) {
    var s = li.querySelector('[lang="' + lang + '"]');
    return (s ? s.textContent : li.textContent).replace(/\s+/g, ' ').trim();
  }

  function esc(v) {
    return window.CSS && CSS.escape ? CSS.escape(v) : String(v).replace(/["\\]/g, '\\$&');
  }

  function setup(fig) {
    if (fig.dataset.diagramReady) return;
    var steps = Array.prototype.slice.call(fig.querySelectorAll('.diagram__steps > li[data-step]'));
    if (!steps.length) return;
    fig.dataset.diagramReady = 'true';

    var svg = fig.querySelector('.diagram__svg');
    var total = steps.length;

    /* Wrap the SVG in a scrollable viewport so it stays legible on narrow screens. */
    if (svg && !svg.parentElement.classList.contains('diagram__viewport')) {
      var vp = el('div', 'diagram__viewport');
      vp.tabIndex = 0;
      vp.setAttribute('role', 'group');
      var vpLabel = svg.getAttribute('aria-labelledby');
      if (vpLabel) vp.setAttribute('aria-labelledby', vpLabel.split(/\s+/)[0]);
      svg.before(vp);
      vp.append(svg);
    }
    var index = 0;
    var timer = 0;
    var visible = true;

    /* ---- controls (injected) ---- */
    var controls = fig.querySelector('.diagram__controls');
    if (!controls) {
      controls = el('div', 'diagram__controls');
      fig.append(controls);
    }
    controls.textContent = '';
    controls.setAttribute('role', 'group');
    var groupLabel = el('span', 'visually-hidden');
    groupLabel.id = (fig.id || 'dg' + ++uid) + '-controls-label';
    groupLabel.append(bi('Parcourir le schéma étape par étape', 'Step through the diagram'));
    controls.setAttribute('aria-labelledby', groupLabel.id);

    var prev = makeButton('◀', 'Étape précédente', 'Previous step', 'diagram__btn--prev');
    var next = makeButton('▶', 'Étape suivante', 'Next step', 'diagram__btn--next');
    var play = makeButton('⏵', 'Lecture', 'Play', 'diagram__btn--play');
    var counter = el('span', 'diagram__counter');
    counter.setAttribute('aria-hidden', 'true');
    var live = el('p', 'diagram__live visually-hidden');
    live.setAttribute('aria-live', 'polite');
    live.setAttribute('aria-atomic', 'true');
    controls.append(groupLabel, prev, counter, next, play, live);

    steps.forEach(function (li, i) {
      li.classList.add('diagram__step');
      // Pointer convenience; the buttons are the keyboard path.
      li.addEventListener('click', function () {
        stop();
        go(i + 1 === index ? 0 : i + 1);
      });
    });

    function q(sel) {
      return svg ? Array.prototype.slice.call(svg.querySelectorAll(sel)) : [];
    }

    function render(announce) {
      var nodeState = {};
      fig.classList.toggle('is-stepping', index > 0);
      if (index) fig.dataset.current = steps[index - 1].dataset.step;
      else delete fig.dataset.current;

      steps.forEach(function (li) {
        li.classList.remove('is-active', 'is-done');
        li.removeAttribute('aria-current');
      });
      q('[data-edge], [data-node]').forEach(function (n) {
        n.classList.remove('is-active', 'is-done');
      });

      for (var i = 0; i < index; i++) {
        var li = steps[i];
        var state = i === index - 1 ? 'is-active' : 'is-done';
        li.classList.add(state);
        if (state === 'is-active') li.setAttribute('aria-current', 'step');
        q('[data-edge="' + esc(li.dataset.step) + '"]').forEach(function (n) {
          n.classList.add(state);
        });
        (li.dataset.nodes || '').split(/\s+/).forEach(function (id) {
          if (id && nodeState[id] !== 'is-active') nodeState[id] = state;
        });
      }
      Object.keys(nodeState).forEach(function (id) {
        q('[data-node="' + esc(id) + '"]').forEach(function (n) {
          n.classList.add(nodeState[id]);
        });
      });

      counter.textContent = (index ? steps[index - 1].dataset.step : '·') + ' / ' + total;
      prev.disabled = index === 0;
      next.disabled = index === total;

      if (announce) {
        live.textContent = '';
        if (!index) {
          live.append(bi('Vue d’ensemble', 'Overview'));
        } else {
          var cur = steps[index - 1];
          var k = cur.dataset.step;
          live.append(
            bi(
              'Étape ' + k + ' (' + index + ' sur ' + total + ') : ' + langText(cur, 'fr'),
              'Step ' + k + ' (' + index + ' of ' + total + '): ' + langText(cur, 'en')
            )
          );
        }
      }
      fig.dispatchEvent(
        new CustomEvent('diagram:step', {
          bubbles: true,
          detail: { index: index, step: index ? steps[index - 1].dataset.step : null, total: total }
        })
      );
    }

    function go(i, announce) {
      index = Math.max(0, Math.min(total, i));
      render(announce !== false);
    }

    function setPlaying(on) {
      play.querySelector('.diagram__icon').textContent = on ? '⏸' : '⏵';
      var lbl = play.querySelector('.diagram__btn-label');
      lbl.textContent = '';
      lbl.append(on ? bi('Pause', 'Pause') : bi('Lecture', 'Play'));
      fig.classList.toggle('is-playing', on);
    }

    function tick() {
      if (!visible) return;
      if (index >= total) return stop();
      go(index + 1);
      if (index >= total) stop();
    }

    function start() {
      if (reduceMQ.matches) return;
      if (index >= total) go(0, false);
      setPlaying(true);
      tick();
      if (index < total) timer = window.setInterval(tick, PLAY_MS);
    }

    function stop() {
      if (timer) window.clearInterval(timer);
      timer = 0;
      setPlaying(false);
    }

    function syncMotion() {
      if (reduceMQ.matches) stop();
      play.hidden = reduceMQ.matches;
      play.disabled = reduceMQ.matches;
    }

    prev.addEventListener('click', function () {
      stop();
      go(index - 1);
    });
    next.addEventListener('click', function () {
      stop();
      go(index + 1);
    });
    play.addEventListener('click', function () {
      if (timer) stop();
      else start();
    });
    controls.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' || e.key === 'Home') {
        stop();
        go(0);
        e.preventDefault();
        e.stopPropagation();
      } else if (e.key === 'End') {
        stop();
        go(total);
        e.preventDefault();
        e.stopPropagation();
      }
    });
    if (reduceMQ.addEventListener) reduceMQ.addEventListener('change', syncMotion);

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[entries.length - 1].isIntersecting;
        if (!visible && timer) stop();
      }).observe(fig);
    }

    fig._diagramGo = go;
    syncMotion();
    go(0, false);
  }

  function init(root) {
    (root || document).querySelectorAll('[data-diagram]').forEach(setup);
  }

  window.DeckDiagram = {
    init: init,
    go: function (fig, i) {
      if (fig && fig._diagramGo) fig._diagramGo(i);
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      init();
    });
  } else {
    init();
  }
})();
