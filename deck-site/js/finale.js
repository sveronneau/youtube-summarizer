/* finale.js — slides 25–27 behaviour (owner: finale).
 * Snow pause control (slide 27).
 * DOM built with createElement/textContent only (no HTML-string sinks). Classic script.
 */
(function () {
  'use strict';

  function bi(fr, en) {
    var f = document.createDocumentFragment();
    var a = document.createElement('span');
    a.setAttribute('lang', 'fr');
    a.textContent = fr;
    var b = document.createElement('span');
    b.setAttribute('lang', 'en');
    b.textContent = en;
    f.appendChild(b);
    f.appendChild(a);
    return f;
  }

  function clear(node) { node.replaceChildren(); }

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

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initSnow);
  else initSnow();
})();
