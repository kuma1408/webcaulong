/* =============================================================
   "Sản phẩm bạn vừa xem" — lưu tối đa 8 sản phẩm gần nhất trên máy
   người dùng (localStorage) và hiển thị ở trang chủ + trang chi tiết.
   An toàn: chỉ dùng textContent/setAttribute, mã sản phẩm phải là số,
   ảnh chỉ nhận đường dẫn http(s) hoặc tương đối, không nhận javascript:/data:.
   ============================================================= */
(function () {
  'use strict';
  if (window.__recentViewed) return;
  window.__recentViewed = true;

  var KEY = 'badminton_recent_v1';
  var MAX = 8;
  var page = decodeURIComponent((location.pathname.split('/').pop() || '').toLowerCase());
  var isDetail = page === 'chitiet.html';
  var isHome = page === 'trangchu.html' || page === '' || page === 'index.html';
  if (!isDetail && !isHome) return;

  function read() {
    try {
      var list = JSON.parse(localStorage.getItem(KEY) || '[]');
      return Array.isArray(list) ? list.filter(valid).slice(0, MAX) : [];
    } catch (_) { return []; }
  }
  function write(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX))); } catch (_) {}
  }
  function valid(item) {
    return item && /^\d{1,9}$/.test(String(item.id)) && typeof item.name === 'string' && item.name.length > 0;
  }
  function safeImage(src) {
    if (typeof src !== 'string' || !src) return '';
    try {
      var url = new URL(src, location.href);
      return (url.protocol === 'http:' || url.protocol === 'https:') ? url.href : '';
    } catch (_) { return ''; }
  }

  /* ---------- Ghi lại sản phẩm đang xem (trang chi tiết) ---------- */
  function currentId() {
    var id = new URLSearchParams(location.search).get('id');
    return id && /^\d{1,9}$/.test(id) ? id : '';
  }
  function recordCurrent() {
    var id = currentId();
    var nameEl = document.getElementById('productName');
    if (!id || !nameEl) return false;
    var name = (nameEl.textContent || '').trim();
    if (!name || /^Đang tải|Chưa tải được|Không tìm thấy/i.test(name)) return false;
    var priceEl = document.getElementById('productPrice');
    var imgEl = document.getElementById('mainProductImage');
    var price = priceEl ? (priceEl.textContent || '').trim() : '';
    if (!price || price === '0 ₫') return false;
    var item = { id: id, name: name.slice(0, 140), price: price.slice(0, 40), image: safeImage(imgEl && imgEl.getAttribute('src')), at: Date.now() };
    var list = read().filter(function (x) { return String(x.id) !== id; });
    list.unshift(item);
    write(list);
    return true;
  }

  /* ---------- Hiển thị dải sản phẩm ---------- */
  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }
  function render() {
    var old = document.getElementById('recentViewed');
    if (old) old.remove();
    var exclude = isDetail ? currentId() : '';
    var items = read().filter(function (x) { return String(x.id) !== exclude; });
    if (!items.length) return;

    var section = el('section', 'rv-section');
    section.id = 'recentViewed';
    section.setAttribute('aria-labelledby', 'recentViewedTitle');
    var head = el('div', 'rv-head');
    var titles = el('div', 'rv-titles');
    titles.appendChild(el('p', 'rv-kicker', 'Lịch sử xem'));
    var h2 = el('h2', 'rv-title', 'Sản phẩm bạn vừa xem');
    h2.id = 'recentViewedTitle';
    titles.appendChild(h2);
    head.appendChild(titles);
    var clear = el('button', 'rv-clear', 'Xoá lịch sử');
    clear.type = 'button';
    clear.addEventListener('click', function () {
      write([]);
      section.classList.add('is-leaving');
      setTimeout(function () { section.remove(); }, 320);
    });
    head.appendChild(clear);
    section.appendChild(head);

    var track = el('div', 'rv-track');
    track.setAttribute('role', 'list');
    items.forEach(function (item, index) {
      var card = el('a', 'rv-card');
      card.href = 'chitiet.html?id=' + encodeURIComponent(item.id);
      card.setAttribute('role', 'listitem');
      card.style.setProperty('--rv-i', String(Math.min(index, 7)));
      var media = el('span', 'rv-media');
      var src = safeImage(item.image);
      if (src) {
        var img = document.createElement('img');
        img.src = src; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
        img.addEventListener('error', function () { img.remove(); });
        media.appendChild(img);
      }
      card.appendChild(media);
      var body = el('span', 'rv-body');
      body.appendChild(el('span', 'rv-name', item.name));
      if (item.price) body.appendChild(el('span', 'rv-price', item.price));
      card.appendChild(body);
      track.appendChild(card);
    });
    section.appendChild(track);

    var main = document.querySelector('main') || document.body;
    var anchor = isHome ? document.querySelector('.section--products') : null;
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(section, anchor.nextSibling);
    else main.appendChild(section);
  }

  function start() {
    if (isDetail) {
      // Thông tin sản phẩm được tải bất đồng bộ: chờ tên + giá xuất hiện rồi mới ghi.
      var done = recordCurrent();
      render();
      if (!done) {
        var nameEl = document.getElementById('productName');
        var priceEl = document.getElementById('productPrice');
        var obs = new MutationObserver(function () {
          if (recordCurrent()) { obs.disconnect(); }
        });
        [nameEl, priceEl].forEach(function (n) { if (n) obs.observe(n, { childList: true, characterData: true, subtree: true }); });
        setTimeout(function () { obs.disconnect(); }, 20000);
      }
    } else {
      render();
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
