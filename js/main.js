/* Concept Refinishing preview, shared by every page: mobile menu, Coming Soon modal, before/after slider. No dependencies. */
(function () {
  'use strict';

  var burger = document.querySelector('.burger');
  var mnav = document.getElementById('mnav');
  var modal = document.getElementById('cs-modal');
  var pageLabel = document.getElementById('cs-page');
  var trigger = null;
  var closeTimer = null;
  var savedY = 0;

  /* Mobile menu */
  function setNav(open) {
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    mnav.hidden = !open;
  }
  burger.addEventListener('click', function () { setNav(mnav.hidden); });
  mnav.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { setNav(false); burger.focus(); }
  });
  mnav.querySelectorAll('a[href]').forEach(function (a) {
    a.addEventListener('click', function () { setNav(false); });
  });
  var wide = window.matchMedia('(min-width: 1101px)');
  var onWide = function (e) { if (e.matches) setNav(false); };
  if (wide.addEventListener) wide.addEventListener('change', onWide); else wide.addListener(onWide);

  /* Scroll lock that keeps the visitor's place, iOS included */
  function lock(on) {
    var b = document.body;
    if (on) {
      savedY = window.scrollY || window.pageYOffset;
      b.style.top = -savedY + 'px';
      b.classList.add('is-locked');
    } else {
      b.classList.remove('is-locked');
      b.style.top = '';
      var root = document.documentElement;
      var prev = root.style.scrollBehavior;
      root.style.scrollBehavior = 'auto';
      window.scrollTo(0, savedY);
      root.style.scrollBehavior = prev;
    }
  }

  /* Coming Soon modal */
  function focusables() {
    return Array.prototype.slice.call(modal.querySelectorAll('button, a[href]'));
  }
  function openModal(page, from) {
    trigger = mnav.hidden ? from : burger;
    setNav(false);
    if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
    pageLabel.textContent = page;
    modal.classList.remove('ov-out');
    if (modal.hidden) lock(true);
    modal.hidden = false;
    modal.querySelector('[data-close]').focus({ preventScroll: true });
  }
  function closeModal() {
    if (modal.hidden || modal.classList.contains('ov-out')) return;
    modal.classList.add('ov-out');
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    closeTimer = setTimeout(function () {
      closeTimer = null;
      modal.hidden = true;
      modal.classList.remove('ov-out');
      lock(false);
      if (trigger && trigger.focus) trigger.focus({ preventScroll: true });
    }, reduce ? 0 : 200);
  }
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-page]');
    if (el) { e.preventDefault(); openModal(el.getAttribute('data-page'), el); }
  });
  modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
  modal.querySelector('[data-close]').addEventListener('click', closeModal);
  modal.querySelector('[data-back]').addEventListener('click', closeModal);
  modal.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { e.preventDefault(); closeModal(); return; }
    if (e.key !== 'Tab') return;
    var f = focusables(), first = f[0], last = f[f.length - 1], a = document.activeElement;
    if (e.shiftKey && (a === first || !modal.contains(a))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (a === last || !modal.contains(a))) { e.preventDefault(); first.focus(); }
  });

  /* Before and after slider: native range input, so mouse, touch and keys all work */
  var range = document.querySelector('.cmp-range');
  var before = document.querySelector('.cmp-before');
  var line = document.querySelector('.cmp-line');
  if (!range || !before || !line) return;
  function update() {
    var v = Number(range.value);
    before.style.clipPath = 'inset(0 ' + (100 - v) + '% 0 0)';
    line.style.left = v + '%';
    range.setAttribute('aria-valuetext', v + ' percent before, ' + (100 - v) + ' percent after');
  }
  range.addEventListener('input', update);
  update();
})();
