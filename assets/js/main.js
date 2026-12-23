/* =========================================================
   宜春 · 山水有约 —— 全站公共交互
   1. 移动端汉堡菜单
   2. 顶部导航滚动态
   3. 滚动出现动画
   ========================================================= */
(function () {
  'use strict';

  var header = document.querySelector('[data-header]');
  var nav = document.querySelector('[data-nav]');
  var toggle = document.querySelector('[data-nav-toggle]');
  var backdrop = document.querySelector('[data-nav-backdrop]');
  var mobileQuery = window.matchMedia('(max-width: 900px)');
  var menuOpen = false;

  /* ---------- 顶部导航滚动态 ---------- */
  function updateHeader() {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 12);
  }

  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });

  /* ---------- 移动端汉堡菜单 ---------- */
  function syncMenuAccessibility() {
    if (!nav) return;

    if (mobileQuery.matches) {
      if (menuOpen) {
        nav.removeAttribute('inert');
        nav.setAttribute('aria-hidden', 'false');
      } else {
        nav.setAttribute('inert', '');
        nav.setAttribute('aria-hidden', 'true');
      }
    } else {
      menuOpen = false;
      nav.classList.remove('is-open');
      nav.removeAttribute('inert');
      nav.removeAttribute('aria-hidden');
      if (toggle) {
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-label', '打开导航菜单');
      }
      if (backdrop) backdrop.classList.remove('is-visible');
      document.body.classList.remove('nav-open');
    }
  }

  function setMenu(open) {
    if (!nav || !toggle) return;
    menuOpen = open;

    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? '关闭导航菜单' : '打开导航菜单');

    if (backdrop) backdrop.classList.toggle('is-visible', open && mobileQuery.matches);
    document.body.classList.toggle('nav-open', open && mobileQuery.matches);

    if (mobileQuery.matches) {
      if (open) {
        nav.removeAttribute('inert');
        nav.setAttribute('aria-hidden', 'false');
      } else {
        nav.setAttribute('inert', '');
        nav.setAttribute('aria-hidden', 'true');
      }
    }
  }

  if (nav && toggle) {
    syncMenuAccessibility();

    toggle.addEventListener('click', function () {
      setMenu(!menuOpen);
    });

    if (backdrop) {
      backdrop.addEventListener('click', function () {
        setMenu(false);
      });
    }

    nav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        if (mobileQuery.matches) setMenu(false);
      });
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && menuOpen) {
        setMenu(false);
        toggle.focus();
      }
    });

    var handleViewportChange = function () {
      setMenu(false);
      syncMenuAccessibility();
    };

    if (typeof mobileQuery.addEventListener === 'function') {
      mobileQuery.addEventListener('change', handleViewportChange);
    } else if (typeof mobileQuery.addListener === 'function') {
      mobileQuery.addListener(handleViewportChange);
    }
  }

  /* ---------- 滚动出现动画 ---------- */
  var revealItems = Array.prototype.slice.call(document.querySelectorAll('.reveal'));

  function showAllReveal() {
    revealItems.forEach(function (item) {
      item.classList.add('is-visible');
    });
  }

  if (!('IntersectionObserver' in window)) {
    showAllReveal();
  } else if (revealItems.length) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.12,
      rootMargin: '0px 0px -8% 0px'
    });

    revealItems.forEach(function (item) {
      observer.observe(item);
    });

    // 兜底：若因脚本或浏览器原因未触发，1.6 秒后显示全部内容
    window.setTimeout(showAllReveal, 1600);
  }
})();
