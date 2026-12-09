(function () {
  'use strict';

  if (window.__auroraFx) return;
  window.__auroraFx = true;

  var clamp = function (v, min, max) {
    return v < min ? min : v > max ? max : v;
  };

  function init() {
    if (!document.body || document.body.classList.contains('admin-body')) return;

    var reducedMotion = window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var finePointer = window.matchMedia &&
      window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    // 1. Product Card 3D Tilt + Glare
    if (!reducedMotion && finePointer) {
      try {
        var CARD_SEL = '.product-card, .product-card-upgraded';
        var activeCard = null;
        var pendingTilt = null;
        var tiltRaf = 0;

        var ensureGlare = function (card) {
          if (card.querySelector(':scope > .af-glare')) return;
          if (getComputedStyle(card).position === 'static') {
            card.style.position = 'relative';
          }
          var glare = document.createElement('span');
          glare.className = 'af-glare';
          glare.setAttribute('aria-hidden', 'true');
          card.appendChild(glare);
        };

        var resetCard = function (card) {
          card.classList.remove('af-tilting');
          card.style.setProperty('--af-rot', '0 0 1 0deg');
          card.style.setProperty('--af-gx', '50%');
          card.style.setProperty('--af-gy', '50%');
        };

        var applyTilt = function () {
          tiltRaf = 0;
          if (!pendingTilt || pendingTilt.card !== activeCard) return;
          var card = pendingTilt.card;
          var rect = card.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          var px = clamp((pendingTilt.x - rect.left) / rect.width, 0, 1);
          var py = clamp((pendingTilt.y - rect.top) / rect.height, 0, 1);
          // Nghiêng bằng thuộc tính `rotate` (trục 3D) thay vì `transform`: các lớp cũ khoá
          // transform:none !important khi hover, còn `rotate` thì ghép được với `translate` nhấc thẻ.
          var rx = (0.5 - py) * 12;
          var ry = (px - 0.5) * 12;
          var mag = Math.sqrt(rx * rx + ry * ry);
          card.style.setProperty('--af-rot', mag < 0.05 ? '0 0 1 0deg'
            : (rx / mag).toFixed(3) + ' ' + (ry / mag).toFixed(3) + ' 0 ' + mag.toFixed(2) + 'deg');
          if (card.parentElement && !card.parentElement.classList.contains('af-persp')) {
            card.parentElement.classList.add('af-persp');
          }
          card.style.setProperty('--af-gx', (px * 100).toFixed(1) + '%');
          card.style.setProperty('--af-gy', (py * 100).toFixed(1) + '%');
          card.classList.add('af-tilting');
        };

        document.addEventListener('pointerover', function (e) {
          var card = e.target && e.target.closest ? e.target.closest(CARD_SEL) : null;
          if (!card || (e.relatedTarget && card.contains(e.relatedTarget))) return;
          activeCard = card;
          ensureGlare(card);
        }, { passive: true });

        document.addEventListener('pointermove', function (e) {
          var card = e.target && e.target.closest ? e.target.closest(CARD_SEL) : null;
          if (!card) return;
          if (activeCard !== card) {
            activeCard = card;
            ensureGlare(card);
          }
          pendingTilt = { card: card, x: e.clientX, y: e.clientY };
          if (!tiltRaf) tiltRaf = requestAnimationFrame(applyTilt);
        }, { passive: true });

        document.addEventListener('pointerout', function (e) {
          var card = e.target && e.target.closest ? e.target.closest(CARD_SEL) : null;
          if (!card || (e.relatedTarget && card.contains(e.relatedTarget))) return;
          if (activeCard === card) activeCard = null;
          if (pendingTilt && pendingTilt.card === card) pendingTilt = null;
          resetCard(card);
        }, { passive: true });
      } catch (_) {}
    }

    // 2. Staggered Grid Entrance
    if (!reducedMotion) {
      try {
        var ENTER_SEL = '.product-card, .product-card-upgraded, .category-card';

        var applyEnter = function (elements) {
          var counts = new Map();
          for (var i = 0; i < elements.length; i++) {
            var el = elements[i];
            if (el.classList.contains('af-enter')) continue;
            var parent = el.parentElement || document.body;
            var idx = counts.get(parent) || 0;
            counts.set(parent, idx + 1);
            el.style.setProperty('--af-i', String(idx > 11 ? 11 : idx));
            el.classList.add('af-enter');
          }
        };

        document.addEventListener('animationend', function (e) {
          if (e.animationName === 'af-rise' && e.target && e.target.classList) {
            e.target.classList.remove('af-enter');
          }
        });

        // Thẻ đã có sẵn trong viewport lúc DOMContentLoaded
        var existing = document.querySelectorAll(ENTER_SEL);
        var visible = [];
        var vh = window.innerHeight || document.documentElement.clientHeight;
        for (var j = 0; j < existing.length; j++) {
          var r = existing[j].getBoundingClientRect();
          if (r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < vh) {
            visible.push(existing[j]);
          }
        }
        if (visible.length) applyEnter(visible);

        var gridObs = new MutationObserver(function (mutations) {
          var added = [];
          for (var m = 0; m < mutations.length; m++) {
            var nodes = mutations[m].addedNodes;
            for (var n = 0; n < nodes.length; n++) {
              var node = nodes[n];
              if (node.nodeType !== 1) continue;
              if (node.matches && node.matches(ENTER_SEL)) {
                added.push(node);
              } else if (node.querySelectorAll) {
                var nested = node.querySelectorAll(ENTER_SEL);
                for (var k = 0; k < nested.length; k++) added.push(nested[k]);
              }
            }
          }
          if (added.length) applyEnter(added);
        });
        gridObs.observe(document.body, { childList: true, subtree: true });
      } catch (_) {}
    }

    // 3. Footer Wave — footer do auth.js chèn muộn, nên thử lại khi trang tải xong.
    var addWave = function () {
      var footer = document.querySelector('footer.bs-footer') || document.querySelector('footer');
      if (!footer) return false;
      if (!footer.querySelector(':scope > .af-wave')) {
        if (getComputedStyle(footer).position === 'static') {
          footer.style.position = 'relative';
        }
        var wave = document.createElement('div');
        wave.className = 'af-wave';
        wave.setAttribute('aria-hidden', 'true');
        wave.innerHTML =
          '<svg viewBox="0 0 1440 60" preserveAspectRatio="none">' +
            '<path class="af-wave__a" d="M0,30 Q180,-10 360,30 T720,30 T1080,30 T1440,30 T1800,30 T2160,30 T2520,30 T2880,30 L2880,60 L0,60 Z"/>' +
            '<path class="af-wave__b" d="M0,34 Q180,62 360,34 T720,34 T1080,34 T1440,34 T1800,34 T2160,34 T2520,34 T2880,34 L2880,60 L0,60 Z"/>' +
          '</svg>';
        footer.insertBefore(wave, footer.firstChild);
      }
      // Tô sóng đúng màu nền thật của footer (mỗi trang/giao diện một màu).
      var fw = footer.querySelector(':scope > .af-wave');
      var fbg = getComputedStyle(footer).backgroundColor;
      if (fw && fbg && fbg !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(fbg)) fw.style.color = fbg;
      return true;
    };
    // auth.js có thể chèn hoặc viết lại nội dung footer sau khi lớp này chạy,
    // nên gắn lại sóng mỗi khi nó bị xoá (theo dõi trong 15 giây đầu là đủ).
    try {
      var retryWave = function () { try { addWave(); } catch (_) {} };
      retryWave();
      window.addEventListener('load', retryWave, { once: true });
      var waveObs = new MutationObserver(function () {
        var f = document.querySelector('footer.bs-footer') || document.querySelector('footer');
        if (!f || !f.querySelector(':scope > .af-wave')) retryWave();
      });
      waveObs.observe(document.body, { childList: true, subtree: true });
      setTimeout(function () { waveObs.disconnect(); }, 15000);
      // Đổi giao diện sáng/tối: tô lại màu sóng sau khi màu footer chuyển xong.
      new MutationObserver(function () { setTimeout(retryWave, 450); })
        .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
    } catch (_) {}

    // 4. Magnetic Buttons
    if (!reducedMotion && finePointer) {
      try {
        var BTN_SEL = '.hero .button, .hero .nova-btn, .button--accent';
        var magRaf = 0;
        var magTarget = null;
        var magData = null;

        document.addEventListener('pointermove', function (e) {
          var btn = e.target && e.target.closest ? e.target.closest(BTN_SEL) : null;
          if (!btn) return;
          magTarget = btn;
          magData = { btn: btn, x: e.clientX, y: e.clientY };
          if (!magRaf) {
            magRaf = requestAnimationFrame(function () {
              magRaf = 0;
              if (!magData || magData.btn !== magTarget) return;
              var r = magData.btn.getBoundingClientRect();
              if (!r.width || !r.height) return;
              var nx = clamp(((magData.x - r.left) / r.width - 0.5) * 2, -1, 1);
              var ny = clamp(((magData.y - r.top) / r.height - 0.5) * 2, -1, 1);
              magData.btn.style.translate = (nx * 6).toFixed(2) + 'px ' + (ny * 4).toFixed(2) + 'px';
            });
          }
        }, { passive: true });

        document.addEventListener('pointerout', function (e) {
          var btn = e.target && e.target.closest ? e.target.closest(BTN_SEL) : null;
          if (!btn || (e.relatedTarget && btn.contains(e.relatedTarget))) return;
          if (magTarget === btn) magTarget = null;
          if (magData && magData.btn === btn) magData = null;
          btn.style.translate = '';
        }, { passive: true });
      } catch (_) {}
    }

    // 7. Hero Image Parallax
    if (!reducedMotion && finePointer) {
      try {
        var hero = document.querySelector('.hero');
        var heroImg = hero ? hero.querySelector('img') : null;
        if (hero && heroImg) {
          var heroRaf = 0;
          var heroActive = false;
          var hx = 0;
          var hy = 0;

          hero.addEventListener('pointermove', function (e) {
            heroActive = true;
            hx = e.clientX;
            hy = e.clientY;
            if (!heroRaf) {
              heroRaf = requestAnimationFrame(function () {
                heroRaf = 0;
                if (!heroActive) return;
                var r = hero.getBoundingClientRect();
                if (!r.width || !r.height) return;
                var dx = clamp(((hx - r.left) / r.width - 0.5) * 2, -1, 1);
                var dy = clamp(((hy - r.top) / r.height - 0.5) * 2, -1, 1);
                heroImg.style.translate = (dx * 14).toFixed(2) + 'px ' + (dy * 10).toFixed(2) + 'px';
              });
            }
          }, { passive: true });

          hero.addEventListener('pointerleave', function () {
            heroActive = false;
            if (heroRaf) {
              cancelAnimationFrame(heroRaf);
              heroRaf = 0;
            }
            heroImg.style.translate = '';
          }, { passive: true });
        }
      } catch (_) {}
    }

    // 8. Cart Count Bump
    if (!reducedMotion) {
      try {
        var attachCart = function () {
          var link = document.querySelector('.cart-link');
          if (!link) return false;
          var lastText = link.textContent;
          var cartObs = new MutationObserver(function () {
            var nextText = link.textContent;
            if (nextText !== lastText) {
              lastText = nextText;
              link.classList.remove('af-bump');
              void link.offsetWidth;
              link.classList.add('af-bump');
            }
          });
          cartObs.observe(link, { characterData: true, childList: true, subtree: true });
          link.addEventListener('animationend', function (e) {
            if (e.animationName === 'af-bump') link.classList.remove('af-bump');
          });
          return true;
        };

        if (!attachCart()) {
          setTimeout(function () {
            try { attachCart(); } catch (_) {}
          }, 1500);
        }
      } catch (_) {}
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
