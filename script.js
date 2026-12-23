/* =========================================================
   一二布布 · 页面交互
   包含：导航状态 / 阅读进度 / 滚动入场 / 数字滚动 /
        相册大图预览 / 回到顶部 / 首屏视差
   ========================================================= */

(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- 1. 导航：滚动态 + 当前区块高亮 ---------------- */
  var header = document.getElementById('siteHead');
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav-link'));

  function syncHeader() {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 12);
  }
  syncHeader();
  window.addEventListener('scroll', syncHeader, { passive: true });

  var sections = navLinks
    .map(function (link) { return document.getElementById(link.dataset.target); })
    .filter(Boolean);

  function highlight(id) {
    navLinks.forEach(function (link) {
      link.classList.toggle('is-active', link.dataset.target === id);
    });
  }

  if ('IntersectionObserver' in window && sections.length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) highlight(entry.target.id);
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });

    sections.forEach(function (sec) { spy.observe(sec); });
  }

  /* ---------------- 2. 阅读进度 + 回到顶部 ---------------- */
  var bar = document.getElementById('readingBar');
  var toTop = document.getElementById('toTop');

  function syncScrollUi() {
    var doc = document.documentElement;
    var total = doc.scrollHeight - window.innerHeight;
    var ratio = total > 0 ? Math.min(window.scrollY / total, 1) : 0;
    if (bar) bar.style.transform = 'scaleX(' + ratio + ')';
    if (toTop) toTop.classList.toggle('is-visible', window.scrollY > 460);
  }
  syncScrollUi();
  window.addEventListener('scroll', syncScrollUi, { passive: true });
  window.addEventListener('resize', syncScrollUi);

  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  /* ---------------- 3. 滚动入场 ---------------- */
  var reveals = document.querySelectorAll('.reveal');

  if (!('IntersectionObserver' in window) || reduceMotion) {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -60px 0px' });

    reveals.forEach(function (el) { revealObserver.observe(el); });
  }

  /* ---------------- 4. 数字滚动 ---------------- */
  var counters = document.querySelectorAll('.count[data-to]');

  function runCounter(el) {
    var target = parseInt(el.dataset.to, 10) || 0;
    var suffix = el.dataset.suffix || '';
    var duration = 1400;
    var startTime = 0;

    function frame(now) {
      if (!startTime) startTime = now;
      var progress = Math.min((now - startTime) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(target * eased) + (progress === 1 ? suffix : '');
      if (progress < 1) window.requestAnimationFrame(frame);
    }
    window.requestAnimationFrame(frame);
  }

  if (!('IntersectionObserver' in window) || reduceMotion) {
    counters.forEach(function (el) {
      el.textContent = el.dataset.to + (el.dataset.suffix || '');
    });
  } else {
    var countObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          runCounter(entry.target);
          countObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.55 });

    counters.forEach(function (el) { countObserver.observe(el); });
  }

  /* ---------------- 5. 相册大图预览 ---------------- */
  var lightbox = document.getElementById('lightbox');
  var lbImage = document.getElementById('lbImage');
  var lbCap = document.getElementById('lbCap');
  var lbClose = document.getElementById('lbClose');
  var lastFocused = null;

  function openLightbox(src, caption, trigger) {
    if (!lightbox) return;
    lastFocused = trigger || null;
    lbImage.src = src;
    lbImage.alt = caption || '';
    lbCap.textContent = caption || '';
    lightbox.hidden = false;
    document.body.classList.add('is-locked');
    window.requestAnimationFrame(function () {
      lightbox.classList.add('is-open');
    });
    if (lbClose) lbClose.focus({ preventScroll: true });
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove('is-open');
    document.body.classList.remove('is-locked');
    window.setTimeout(function () {
      lightbox.hidden = true;
      lbImage.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
    }, 260);
    if (lastFocused) lastFocused.focus({ preventScroll: true });
  }

  document.querySelectorAll('.tile').forEach(function (tile) {
    tile.addEventListener('click', function () {
      var img = tile.querySelector('img');
      openLightbox(
        tile.dataset.full || (img ? img.src : ''),
        tile.dataset.cap || (img ? img.alt : ''),
        tile
      );
    });
  });

  if (lbClose) lbClose.addEventListener('click', closeLightbox);

  if (lightbox) {
    lightbox.addEventListener('click', function (event) {
      if (event.target === lightbox) closeLightbox();
    });
  }

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && lightbox && !lightbox.hidden) closeLightbox();
  });

  /* ---------------- 6. 首屏轻微视差 ---------------- */
  var stage = document.getElementById('heroStage');

  if (stage && !reduceMotion && window.matchMedia('(hover: hover)').matches) {
    var layers = [
      { node: stage.querySelector('.p-main'), depth: 12 },
      { node: stage.querySelector('.p-left'), depth: 22 },
      { node: stage.querySelector('.p-right'), depth: 18 },
      { node: stage.querySelector('.spin-badge'), depth: 8 }
    ].filter(function (item) { return item.node; });

    stage.addEventListener('mousemove', function (event) {
      var rect = stage.getBoundingClientRect();
      var x = (event.clientX - rect.left) / rect.width - 0.5;
      var y = (event.clientY - rect.top) / rect.height - 0.5;

      layers.forEach(function (item) {
        item.node.style.translate = (x * item.depth) + 'px ' + (y * item.depth) + 'px';
      });
    });

    stage.addEventListener('mouseleave', function () {
      layers.forEach(function (item) { item.style.translate = '0px 0px'; });
    });
  }
})();
