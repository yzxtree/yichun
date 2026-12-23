/* =========================================================
   宜春 · 山水有约 —— 首页轮播图
   交互点：自动播放、上一张/下一张、圆点切换、暂停/继续、
           键盘方向键、触摸左右滑动、悬停暂停
   ========================================================= */
(function () {
  'use strict';

  var root = document.querySelector('[data-carousel]');
  if (!root) return;

  var slides = Array.prototype.slice.call(root.querySelectorAll('[data-slide]'));
  if (slides.length < 2) return;

  var dots = Array.prototype.slice.call(root.querySelectorAll('[data-carousel-dot]'));
  var prevBtn = root.querySelector('[data-carousel-prev]');
  var nextBtn = root.querySelector('[data-carousel-next]');
  var toggleBtn = root.querySelector('[data-carousel-toggle]');
  var counter = root.querySelector('[data-carousel-current]');
  var status = root.querySelector('[data-carousel-status]');

  var current = Math.max(0, slides.findIndex(function (slide) {
    return slide.classList.contains('is-active');
  }));

  var interval = 6500;
  var timer = null;
  var userPaused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hoverPaused = false;
  var focusPaused = false;

  function pad(number) {
    return number < 10 ? '0' + number : String(number);
  }

  function slideTitle(index) {
    var label = slides[index].getAttribute('aria-label') || '';
    var parts = label.split('：');
    return parts.length > 1 ? parts.slice(1).join('：') : '第 ' + (index + 1) + ' 张';
  }

  function canAutoplay() {
    return !userPaused && !hoverPaused && !focusPaused && !document.hidden;
  }

  function stopTimer() {
    if (timer) {
      window.clearTimeout(timer);
      timer = null;
    }
  }

  function schedule() {
    stopTimer();
    if (!canAutoplay()) return;

    timer = window.setTimeout(function () {
      goTo(current + 1);
    }, interval);
  }

  function updateControls(index) {
    if (counter) counter.textContent = pad(index + 1);

    dots.forEach(function (dot, dotIndex) {
      if (dotIndex === index) {
        dot.setAttribute('aria-current', 'true');
      } else {
        dot.removeAttribute('aria-current');
      }
    });

    if (status) {
      status.textContent = '第 ' + (index + 1) + ' 张，共 ' + slides.length + ' 张：' + slideTitle(index);
    }
  }

  function goTo(next, announce) {
    var target = ((next % slides.length) + slides.length) % slides.length;
    if (target === current) {
      schedule();
      return;
    }

    var outgoing = slides[current];
    var incoming = slides[target];

    outgoing.classList.remove('is-active');
    outgoing.setAttribute('aria-hidden', 'true');
    outgoing.setAttribute('inert', '');

    incoming.classList.add('is-active');
    incoming.removeAttribute('aria-hidden');
    incoming.removeAttribute('inert');

    current = target;
    updateControls(current);
    if (announce) {
      // 让屏幕阅读器在手动切换时念出当前幻灯片名称
      if (status) status.textContent = '第 ' + (current + 1) + ' 张，共 ' + slides.length + ' 张：' + slideTitle(current);
    }
    schedule();
  }

  function setPausedState(paused) {
    if (!toggleBtn) return;
    toggleBtn.classList.toggle('is-paused', paused);
    toggleBtn.setAttribute('aria-pressed', String(paused));
    toggleBtn.setAttribute('aria-label', paused ? '继续自动轮播' : '暂停自动轮播');
  }

  // 初始化：整理非当前幻灯片的可访问性状态
  slides.forEach(function (slide, index) {
    if (index !== current) {
      slide.setAttribute('aria-hidden', 'true');
      slide.setAttribute('inert', '');
    } else {
      slide.removeAttribute('aria-hidden');
      slide.classList.add('is-active');
    }
  });
  updateControls(current);
  setPausedState(userPaused);
  schedule();

  /* ---------- 按钮控制 ---------- */
  if (prevBtn) {
    prevBtn.addEventListener('click', function () {
      goTo(current - 1, true);
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', function () {
      goTo(current + 1, true);
    });
  }

  dots.forEach(function (dot, index) {
    dot.addEventListener('click', function () {
      goTo(index, true);
    });
  });

  if (toggleBtn) {
    toggleBtn.addEventListener('click', function () {
      userPaused = !userPaused;
      setPausedState(userPaused);
      schedule();
    });
  }

  /* ---------- 键盘控制 ---------- */
  root.addEventListener('keydown', function (event) {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goTo(current - 1, true);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      goTo(current + 1, true);
    }
  });

  /* ---------- 鼠标悬停暂停 ---------- */
  root.addEventListener('mouseenter', function () {
    hoverPaused = true;
    stopTimer();
  });

  root.addEventListener('mouseleave', function () {
    hoverPaused = false;
    schedule();
  });

  /* ---------- 键盘焦点进入时暂停 ---------- */
  root.addEventListener('focusin', function () {
    focusPaused = true;
    stopTimer();
  });

  root.addEventListener('focusout', function (event) {
    if (!root.contains(event.relatedTarget)) {
      focusPaused = false;
      schedule();
    }
  });

  /* ---------- 页面切到后台时暂停 ---------- */
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      stopTimer();
    } else {
      schedule();
    }
  });

  /* ---------- 触摸左右滑动 ---------- */
  var slidesLayer = root.querySelector('.carousel__slides');
  var touchStartX = 0;
  var touchStartY = 0;
  var touchTracking = false;

  if (slidesLayer) {
    slidesLayer.addEventListener('pointerdown', function (event) {
      if (event.pointerType === 'mouse') return;
      touchStartX = event.clientX;
      touchStartY = event.clientY;
      touchTracking = true;
    });

    slidesLayer.addEventListener('pointerup', function (event) {
      if (!touchTracking) return;
      touchTracking = false;

      var deltaX = event.clientX - touchStartX;
      var deltaY = event.clientY - touchStartY;
      if (Math.abs(deltaX) > 52 && Math.abs(deltaX) > Math.abs(deltaY)) {
        goTo(current + (deltaX < 0 ? 1 : -1), true);
      }
    });

    slidesLayer.addEventListener('pointercancel', function () {
      touchTracking = false;
    });
  }
})();
