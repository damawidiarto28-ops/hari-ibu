(function () {
  var VALID_USER = 'bunda';
  var VALID_PW = 'sayang';

  var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
  var heartRain = document.getElementById('heart-rain');
  var currentSlide = 1;
  var isTransitioning = false;

  // ==================== RISING LOVE HEARTS TRANSITION ====================
  var HEART_COLORS = [
    '#ff3b6b', '#ff5d85', '#ff7aa2', '#ff99b8',
    '#ff5252', '#ff85a1', '#ffb3c6', '#e94f6e'
  ];

  function spawnHeartRain(count) {
    var total = count || 30;
    for (var i = 0; i < total; i++) {
      var el = document.createElement('div');
      el.className = 'rising-heart';
      var size = 18 + Math.random() * 42;
      var leftPct = Math.random() * 98;
      var dur = 1.05 + Math.random() * 0.95;
      var delay = Math.random() * 0.42;
      var sway = (Math.random() - 0.5) * 90;
      var rotStart = (Math.random() - 0.5) * 34;
      var rotMid = -rotStart * 0.9 + (Math.random() - 0.5) * 18;
      var rotEnd = (Math.random() - 0.5) * 32;
      var maxOp = 0.72 + Math.random() * 0.28;
      var color = HEART_COLORS[Math.floor(Math.random() * HEART_COLORS.length)];

      el.style.left = leftPct + '%';
      el.style.width = size + 'px';
      el.style.height = size + 'px';
      el.style.color = color;
      el.style.setProperty('--dur', dur.toFixed(2) + 's');
      el.style.setProperty('--delay', delay.toFixed(2) + 's');
      el.style.setProperty('--sway', sway.toFixed(1) + 'px');
      el.style.setProperty('--rot-start', rotStart.toFixed(1) + 'deg');
      el.style.setProperty('--rot-mid', rotMid.toFixed(1) + 'deg');
      el.style.setProperty('--rot-end', rotEnd.toFixed(1) + 'deg');
      el.style.setProperty('--max-op', maxOp.toFixed(2));
      el.innerHTML = '<svg viewBox="0 0 32 30" width="100%" height="100%" style="display:block"><use href="#ico-heart"/></svg>';

      heartRain.appendChild(el);
      (function (node, ms) {
        setTimeout(function () {
          if (node.parentNode) node.parentNode.removeChild(node);
        }, ms);
      })(el, (dur + delay + 0.2) * 1000);
    }
  }

  // ==================== SLIDE SWITCHER (REPLAYS BOTTOM-TO-TOP TEXT) ====================
  function replayTextAnimations(slideEl) {
    slideEl.classList.add('replaying');
    // Force reflow so animations restart from 0%
    void slideEl.offsetWidth;
    slideEl.classList.remove('replaying');
  }

  function goToSlide(targetNum, opts) {
    if (isTransitioning) return;
    if (targetNum === currentSlide && !(opts && opts.force)) return;

    var targetEl = document.querySelector('.slide[data-slide="' + targetNum + '"]');
    if (!targetEl) return;

    isTransitioning = true;
    closeQuoteModal();

    if (!(opts && opts.noHearts)) {
      spawnHeartRain(opts && opts.heartCount ? opts.heartCount : 30);
    }

    // Ensure heart web is stopped when returning to slides
    if (document.body.classList.contains('mode-heart')) {
      document.body.classList.remove('mode-heart');
      document.body.classList.add('mode-slides');
      if (typeof window.stopHeartWeb === 'function') window.stopHeartWeb();
    }

    slides.forEach(function (s) {
      if (s === targetEl) {
        s.classList.add('active');
        replayTextAnimations(s);
      } else {
        s.classList.remove('active');
      }
    });

    currentSlide = targetNum;

    setTimeout(function () {
      isTransitioning = false;
    }, 450);
  }

  // Bind navigation buttons
  document.querySelectorAll('[data-go]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var n = parseInt(btn.getAttribute('data-go'), 10);
      if (!isNaN(n)) goToSlide(n);
    });
  });

  // ==================== SLIDE 1: LOGIN ====================
  var loginForm = document.getElementById('login-form');
  var userInput = document.getElementById('input-user');
  var pwInput = document.getElementById('input-pw');
  var loginError = document.getElementById('login-error');
  var loginCard = document.querySelector('.s1-card');
  var togglePw = document.getElementById('toggle-pw');

  togglePw.addEventListener('click', function () {
    var isHidden = pwInput.type === 'password';
    pwInput.type = isHidden ? 'text' : 'password';
    togglePw.setAttribute('aria-label', isHidden ? 'Sembunyikan password' : 'Tampilkan password');
  });

  function clearError() {
    if (loginError.textContent) loginError.textContent = '';
  }

  userInput.addEventListener('input', clearError);
  pwInput.addEventListener('input', clearError);

  loginForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var u = (userInput.value || '').trim().toLowerCase();
    var p = (pwInput.value || '').trim().toLowerCase();

    if (u === VALID_USER && p === VALID_PW) {
      loginError.textContent = '';
      userInput.blur();
      pwInput.blur();
      goToSlide(2, { heartCount: 38 });
    } else {
      loginError.textContent = 'Oops, user atau passwordnya salah ya bunda ❤';
      loginCard.classList.remove('shake');
      void loginCard.offsetWidth;
      loginCard.classList.add('shake');
      if (u !== VALID_USER) {
        userInput.focus();
      } else {
        pwInput.focus();
      }
    }
  });

  // ==================== SLIDE 4: QUOTE ZOOM MODAL ====================
  var quoteCards = Array.prototype.slice.call(document.querySelectorAll('.quote-card'));
  var quoteTexts = quoteCards.map(function (c) {
    var p = c.querySelector('p');
    return p ? p.textContent.trim() : '';
  });

  var qModal = document.getElementById('quote-modal');
  var qmLabel = document.getElementById('qm-label');
  var qmText = document.getElementById('qm-text');
  var qmPrev = document.getElementById('qm-prev');
  var qmNext = document.getElementById('qm-next');
  var activeQuoteIdx = 0;

  function renderQuoteModal(idx) {
    activeQuoteIdx = (idx + quoteTexts.length) % quoteTexts.length;
    qmLabel.textContent = 'Pesan untuk Bunda ' + (activeQuoteIdx + 1) + ' / ' + quoteTexts.length + ' ❤';
    qmText.textContent = quoteTexts[activeQuoteIdx];
  }

  function openQuoteModal(idx) {
    renderQuoteModal(idx);
    qModal.hidden = false;
    qModal.setAttribute('aria-hidden', 'false');
    spawnHeartRain(10);
  }

  function closeQuoteModal() {
    if (!qModal || qModal.hidden) return;
    qModal.hidden = true;
    qModal.setAttribute('aria-hidden', 'true');
  }

  quoteCards.forEach(function (card) {
    card.addEventListener('click', function () {
      var idx = parseInt(card.getAttribute('data-quote'), 10);
      openQuoteModal(isNaN(idx) ? 0 : idx);
    });
  });

  document.querySelectorAll('[data-close-modal]').forEach(function (el) {
    el.addEventListener('click', closeQuoteModal);
  });

  qmPrev.addEventListener('click', function () {
    renderQuoteModal(activeQuoteIdx - 1);
  });

  qmNext.addEventListener('click', function () {
    renderQuoteModal(activeQuoteIdx + 1);
  });

  // ==================== SLIDE 5: OPEN PARTICLE HEART WEB ====================
  var btnOpenHeart = document.getElementById('btn-open-heart');
  var btnBackSlides = document.getElementById('btn-back-slides');

  btnOpenHeart.addEventListener('click', function () {
    if (isTransitioning) return;
    isTransitioning = true;
    spawnHeartRain(42);

    setTimeout(function () {
      document.body.classList.remove('mode-slides');
      document.body.classList.add('mode-heart');
      if (typeof window.startHeartWeb === 'function') {
        window.startHeartWeb();
      }
      isTransitioning = false;
    }, 320);
  });

  btnBackSlides.addEventListener('click', function () {
    goToSlide(5, { force: true, heartCount: 24 });
  });

  // ==================== KEYBOARD SHORTCUTS ====================
  window.addEventListener('keydown', function (e) {
    if (!qModal.hidden) {
      if (e.key === 'Escape') closeQuoteModal();
      if (e.key === 'ArrowRight') renderQuoteModal(activeQuoteIdx + 1);
      if (e.key === 'ArrowLeft') renderQuoteModal(activeQuoteIdx - 1);
      return;
    }
    if (document.body.classList.contains('mode-heart')) {
      if (e.key === 'Escape') goToSlide(5, { force: true, heartCount: 24 });
      return;
    }
    if (currentSlide >= 2 && currentSlide <= 4) {
      if (e.key === 'ArrowRight') goToSlide(currentSlide + 1);
      if (e.key === 'ArrowLeft' && currentSlide > 2) goToSlide(currentSlide - 1);
    }
  });
})();
