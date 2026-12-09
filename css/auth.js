/*
 * Badminton Store — xác thực Bearer token và giao diện dùng chung.
 * Tệp này vẫn cung cấp các hàm toàn cục cũ để các trang sản phẩm hiện hữu
 * tiếp tục hoạt động, nhưng mọi danh tính đều do backend suy ra từ token.
 */
(function () {
    'use strict';

    const TOKEN_KEY = 'badminton_access_token';
    const THEME_KEY = 'badminton_theme';
    const SPORT_ASSET_VERSION = '20260921-1';
    const NOVA_ASSET_VERSION = '20261127-mobile-5';

    function ensureSportDesignAssets() {
        const adminPage = /(?:^|\/)admin\.html$/.test(location.pathname);
        if (!adminPage && !document.querySelector('link[href*="css/sport-system.css"]')) {
            const link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = `css/sport-system.css?v=${SPORT_ASSET_VERSION}`;
            document.head.appendChild(link);
        }
        if (!document.querySelector('link[href*="css/ui-polish.css"]')) {
            const link = document.createElement('link');
            link.rel = 'stylesheet'; link.href = 'css/ui-polish.css?v=20261103-flows-1';
            document.head.appendChild(link);
        }
        if (!document.querySelector('link[href*="css/visual-refresh.css"]')) {
            const link = document.createElement('link');
            link.rel = 'stylesheet'; link.href = 'css/visual-refresh.css?v=20261106-motion-1';
            document.head.appendChild(link);
        }
        if (!adminPage && !document.querySelector('link[href*="css/motion-plus.css"]')) {
            const link = document.createElement('link');
            link.rel = 'stylesheet'; link.href = 'css/motion-plus.css?v=20261117-1';
            document.head.appendChild(link);
        }
        if (!adminPage && !document.querySelector('script[src*="css/motion-plus.js"]')) {
            const script = document.createElement('script');
            script.src = 'css/motion-plus.js?v=20261117-1';
            script.defer = true;
            document.head.appendChild(script);
        }
        if (!document.querySelector('script[src*="css/ui-motion.js"]')) {
            const script = document.createElement('script');
            script.src = 'css/ui-motion.js?v=20261105-rounded-1';
            script.defer = true;
            document.head.appendChild(script);
        }
        // Lớp giao diện Nova: luôn nạp sau cùng để đè các lớp cũ một cách nhất quán.
        const novaCss = adminPage ? 'css/admin-nova.css' : 'css/nova.css';
        const novaJs = adminPage ? 'css/admin-nova.js' : 'css/nova.js';
        if (!document.querySelector(`link[href*="${novaCss}"]`)) {
            const link = document.createElement('link');
            link.rel = 'stylesheet'; link.href = `${novaCss}?v=${NOVA_ASSET_VERSION}`;
            const place = () => document.head.appendChild(link);
            place();
            // Giữ Nova đứng sau các stylesheet mà trang khai báo phía dưới script này.
            if (document.readyState === 'loading' && typeof document.addEventListener === 'function') {
                document.addEventListener('DOMContentLoaded', place, { once: true });
            }
        }
        if (!document.querySelector(`script[src*="${novaJs}"]`)) {
            const script = document.createElement('script');
            script.src = `${novaJs}?v=${NOVA_ASSET_VERSION}`;
            script.defer = true;
            document.head.appendChild(script);
        }
        // Lớp Aurora FX: nghiêng thẻ 3D, sóng chân trang, nút hút, nảy giỏ hàng (chỉ trang cửa hàng).
        if (!adminPage && !document.querySelector('link[href*="css/aurora-fx.css"]')) {
            const link = document.createElement('link');
            link.rel = 'stylesheet'; link.href = 'css/aurora-fx.css?v=20261209-1';
            const place = () => document.head.appendChild(link);
            place();
            if (document.readyState === 'loading' && typeof document.addEventListener === 'function') {
                document.addEventListener('DOMContentLoaded', place, { once: true });
            }
        }
        if (!adminPage && !document.querySelector('script[src*="css/aurora-fx.js"]')) {
            const script = document.createElement('script');
            script.src = 'css/aurora-fx.js?v=20261209-1';
            script.defer = true;
            document.head.appendChild(script);
        }
        // Bộ nhận diện "Court & Cork": font riêng + lớp màu cuối cùng (admin dùng admin-court.css trong admin.html).
        if (!document.querySelector('link[href*="family=Barlow+Condensed"]')) {
            const fonts = document.createElement('link');
            fonts.rel = 'stylesheet';
            fonts.href = 'https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=Be+Vietnam+Pro:wght@400;500;600;700&display=swap';
            document.head.appendChild(fonts);
        }
        if (!adminPage && !document.querySelector('link[href*="css/court.css"]')) {
            const link = document.createElement('link');
            link.rel = 'stylesheet'; link.href = 'css/court.css?v=20261210-1';
            const place = () => document.head.appendChild(link);
            place();
            if (document.readyState === 'loading' && typeof document.addEventListener === 'function') {
                document.addEventListener('DOMContentLoaded', place, { once: true });
            }
        }
    }

    ensureSportDesignAssets();
    const configuredBase = document.querySelector('meta[name="api-base"]')?.content?.trim();
    const isGithubPages = window.location.hostname.endsWith('github.io');
    const isLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname) || window.location.protocol === 'file:';
    const PRODUCTION_API = 'https://haianh.alwaysdata.net';

    window.API_BASE = configuredBase || (isGithubPages ? PRODUCTION_API : (isLocal ? 'http://127.0.0.1:5000' : window.location.origin));
    // Khai báo lexical để các script cũ có thể tiếp tục dùng API_BASE/API_HEADERS.
    window.API_HEADERS = { 'Content-Type': 'application/json' };

    const getToken = () => sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY) || '';

    function getApiHeaders(extra = {}) {
        const headers = { ...window.API_HEADERS, ...extra };
        const token = getToken();
        if (token) headers.Authorization = `Bearer ${token}`;
        return headers;
    }

    // Header tĩnh cho fetch cũ; được tạo lại ở mỗi lần tải trang.
    if (getToken()) window.API_HEADERS.Authorization = `Bearer ${getToken()}`;

    class ApiError extends Error {
        constructor(message, status = 0, code = 'request_failed', payload = {}) {
            super(message);
            this.name = 'ApiError';
            this.status = status;
            this.code = code;
            this.payload = payload;
        }
    }

    let currentUser = null;
    let currentUserRequest = null;

    function clearSession() {
        sessionStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(TOKEN_KEY);
        // Dọn dữ liệu xác thực không an toàn từ phiên bản cũ.
        localStorage.removeItem('username');
        localStorage.removeItem('isLoggedIn');
        currentUser = null;
        currentUserRequest = null;
        delete window.API_HEADERS.Authorization;
        window.dispatchEvent(new CustomEvent('badminton:auth-changed', { detail: { user: null } }));
    }

    function saveSession(token, remember = false) {
        clearSession();
        const storage = remember ? localStorage : sessionStorage;
        storage.setItem(TOKEN_KEY, token);
        window.API_HEADERS.Authorization = `Bearer ${token}`;
    }

    async function request(path, options = {}) {
        const requestToken = getToken();
        const { auth = true, json, headers, ...fetchOptions } = options;
        const finalHeaders = auth ? getApiHeaders(headers) : { 'Content-Type': 'application/json', ...(headers || {}) };
        let response;
        try {
            response = await fetch(`${window.API_BASE}${path}`, {
                ...fetchOptions,
                headers: finalHeaders,
                body: json === undefined ? fetchOptions.body : JSON.stringify(json)
            });
        } catch (error) {
            if (error?.name === 'AbortError') throw error;
            // fetch() chỉ trả "Failed to fetch" tiếng Anh khi mất mạng/máy chủ tắt.
            throw new ApiError('Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại.', 0, 'network_error', {});
        }
        let payload = {};
        try {
            payload = await response.json();
        } catch (_) {
            payload = {};
        }
        if (!response.ok || payload.success === false) {
            if (response.status === 401 && auth && requestToken === getToken()) clearSession();
            throw new ApiError(
                payload.message || 'Không thể xử lý yêu cầu lúc này.',
                response.status,
                payload.code || 'request_failed',
                payload
            );
        }
        return payload;
    }

    async function me(force = false) {
        if (!getToken()) return null;
        if (currentUser && !force) return currentUser;
        if (currentUserRequest && !force) return currentUserRequest;
        const token = getToken();
        const pending = request('/api/me')
            .then((data) => {
                if (token !== getToken() || currentUserRequest !== pending) return null;
                currentUser = data.user || data;
                window.dispatchEvent(new CustomEvent('badminton:auth-changed', { detail: { user: currentUser } }));
                return currentUser;
            })
            .catch((error) => {
                if (error.status !== 401) console.warn('Không thể tải hồ sơ:', error.message);
                return null;
            })
            .finally(() => { if (currentUserRequest === pending) currentUserRequest = null; });
        currentUserRequest = pending;
        return pending;
    }

    function safeNext(defaultPage = 'canhan.html') {
        const next = new URLSearchParams(window.location.search).get('next');
        if (!next || /^(?:[a-z]+:)?\/\//i.test(next) || next.includes('\\')) return defaultPage;
        try {
            const url = new URL(next, window.location.href);
            return url.origin === window.location.origin ? `${url.pathname.split('/').pop() || defaultPage}${url.search}${url.hash}` : defaultPage;
        } catch (_) {
            return defaultPage;
        }
    }

    async function login(identity, password, remember = false) {
        const data = await request('/api/dang-nhap', {
            method: 'POST',
            auth: false,
            json: { username: identity, password }
        });
        saveSession(data.access_token, remember);
        currentUser = data.user || null;
        return data;
    }

    async function logout(redirect = true) {
        try {
            if (getToken()) await request('/api/dang-xuat', { method: 'POST' });
        } catch (_) {
            // Vẫn xóa phiên phía trình duyệt nếu backend đang ngoại tuyến.
        } finally {
            clearSession();
        }
        if (redirect) window.location.assign('trangchu.html');
    }

    async function requireAuth() {
        const user = await me();
        if (user) return user;
        const next = encodeURIComponent(`${window.location.pathname.split('/').pop()}${window.location.search}`);
        window.location.replace(`dangnhap.html?next=${next}`);
        return null;
    }

    async function requireAdmin() {
        const user = await requireAuth();
        if (!user) return null;
        if (!['admin', 'superadmin'].includes(user.role)) {
            window.location.replace('canhan.html?notice=admin-only');
            return null;
        }
        return user;
    }

    function safeUrl(value, fallback = '') {
        if (!value) return fallback;
        try {
            const raw = String(value).trim();
            if (raw.startsWith('data:image/') || raw.startsWith('blob:')) return raw;
            const url = new URL(raw, window.location.href);
            if (!['http:', 'https:', 'file:'].includes(url.protocol) || url.username || url.password) return fallback;
            return raw;
        } catch (_) {
            return fallback;
        }
    }

    window.BadmintonAuth = {
        ApiError,
        request,
        login,
        logout,
        me,
        requireAuth,
        requireAdmin,
        getToken,
        getApiHeaders,
        clearSession,
        saveSession,
        safeNext,
        safeUrl,
        apiBase: () => window.API_BASE
    };

    function showToast(message, type = 'info', duration = 3800) {
        let region = document.getElementById('toast-container');
        if (!region) {
            region = document.createElement('div');
            region.id = 'toast-container';
            region.className = 'bs-toast-region';
            region.setAttribute('aria-live', 'polite');
            region.setAttribute('aria-atomic', 'true');
            document.body.appendChild(region);
        }
        const toast = document.createElement('div');
        toast.className = `bs-toast bs-toast--${['success', 'error', 'warning'].includes(type) ? type : 'info'}`;
        toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
        const icon = document.createElement('span');
        icon.className = 'bs-toast__icon';
        icon.setAttribute('aria-hidden', 'true');
        icon.textContent = { success: '✓', error: '!', warning: '!', info: 'i' }[type] || 'i';
        const text = document.createElement('span');
        text.textContent = String(message || 'Đã cập nhật.');
        toast.append(icon, text);
        region.appendChild(toast);
        requestAnimationFrame(() => toast.classList.add('is-visible'));
        window.setTimeout(() => {
            toast.classList.remove('is-visible');
            window.setTimeout(() => toast.remove(), 240);
        }, duration);
    }

    function injectSearchSuggestionStyles() {
        if (document.getElementById('bs-search-suggestion-styles')) return;
        const style = document.createElement('style');
        style.id = 'bs-search-suggestion-styles';
        style.textContent = `
            .bs-search,.site-search{position:relative}
            .bs-search{overflow:visible!important}
            .bs-search-suggestions{position:absolute;z-index:1200;top:calc(100% + 9px);left:50%;width:min(680px,calc(100vw - 28px));max-height:min(72vh,620px);overflow:auto;transform:translateX(-50%);border:1px solid rgba(213,77,42,.22);border-radius:18px;background:#fff;box-shadow:0 24px 60px rgba(74,25,13,.22);color:#2d1914;text-align:left;overscroll-behavior:contain}
            .bs-search-suggestions[hidden]{display:none!important}
            .bs-search-suggestion{width:100%;min-height:92px;display:grid;grid-template-columns:76px minmax(0,1fr) minmax(105px,auto);align-items:center;gap:14px;padding:10px 14px;border:0;border-bottom:1px solid #f2ddd5;background:#fff;color:inherit;text-decoration:none;cursor:pointer}
            .bs-search-suggestion:last-of-type{border-bottom:0}
            .bs-search-suggestion:hover,.bs-search-suggestion.is-active{background:#fff2ec}
            .bs-search-suggestion img{width:76px;height:70px;padding:5px;border:1px solid #f4e3dc;border-radius:13px;background:#fff;object-fit:contain}
            .bs-search-suggestion__copy{min-width:0;display:grid;gap:5px}
            .bs-search-suggestion__copy strong{display:-webkit-box;overflow:hidden;color:#2d1914;font-size:14px;line-height:1.4;-webkit-box-orient:vertical;-webkit-line-clamp:2}
            .bs-search-suggestion__copy small{color:#88645a;font-size:10px;font-weight:750;text-transform:uppercase}
            .bs-search-suggestion__meta{display:flex;align-items:center;flex-wrap:wrap;gap:6px;color:#7c5b52;font-size:10px}.bs-search-suggestion__meta b{padding:3px 6px;border-radius:999px;background:#eef8f2;color:#17844c}.bs-search-suggestion__meta b.is-out{background:#fff0ec;color:#cf321d}
            .bs-search-suggestion__price{display:grid;justify-items:end;gap:3px;color:#d52f16;font-size:13px;font-weight:850;white-space:nowrap}.bs-search-suggestion__price del{color:#9a7970;font-size:10px;font-weight:650}.bs-search-suggestion__price em{padding:3px 6px;border-radius:999px;background:#ffe6dc;color:#cf321d;font-size:9px;font-style:normal}
            .bs-search-suggestions__status,.bs-search-suggestions__all{display:block;padding:13px 15px;color:#79584f;font-size:12px;text-align:center}
            .bs-search-suggestions__all{border-top:1px solid #f2ddd5;background:#fff9f6;color:#c72d16;font-weight:800;text-decoration:none}
            .bs-search-suggestions__all:hover{background:#ffede5}
            html[data-theme="dark"] .bs-search-suggestions,html[data-theme="dark"] .bs-search-suggestion{border-color:#56352d;background:#241713;color:#fff4ef}
            html[data-theme="dark"] .bs-search-suggestion:hover,html[data-theme="dark"] .bs-search-suggestion.is-active,html[data-theme="dark"] .bs-search-suggestions__all{background:#38211a}
            html[data-theme="dark"] .bs-search-suggestion__copy strong{color:#fff4ef}
            html[data-theme="dark"] .bs-search-suggestion__copy small,html[data-theme="dark"] .bs-search-suggestions__status{color:#c9aaa0}
            @media(max-width:680px){.bs-search-suggestion{grid-template-columns:58px minmax(0,1fr);min-height:78px;padding:9px 10px}.bs-search-suggestion img{width:58px;height:58px}.bs-search-suggestion__price{grid-column:2;justify-items:start;display:flex;align-items:center;gap:7px}.bs-search-suggestions{max-height:min(68vh,500px)}}
        `;
        document.head.appendChild(style);
    }

    function setupSearchSuggestions() {
        injectSearchSuggestionStyles();
        document.querySelectorAll('.bs-search, .site-search').forEach((form) => {
            if (form.dataset.suggestionsReady === 'true') return;
            // Trang chủ có bộ gợi ý giàu thông tin riêng. Không gắn thêm một
            // dropdown thứ hai vào cùng ô tìm kiếm.
            if (form.querySelector('#searchSuggestions, [data-search-suggestions-owned]')) return;
            const input = form.querySelector('input[name="q"], input[type="search"]');
            if (!input) return;
            form.dataset.suggestionsReady = 'true';
            input.setAttribute('autocomplete', 'off');
            input.setAttribute('aria-autocomplete', 'list');
            input.setAttribute('aria-expanded', 'false');

            const panel = document.createElement('div');
            const panelId = `search-suggestions-${Math.random().toString(36).slice(2, 9)}`;
            panel.id = panelId;
            panel.className = 'bs-search-suggestions';
            panel.setAttribute('role', 'listbox');
            panel.hidden = true;
            input.setAttribute('aria-controls', panelId);
            form.appendChild(panel);

            let timer = 0;
            let controller = null;
            let activeIndex = -1;
            let searchGeneration = 0;

            const close = () => {
                searchGeneration++;
                window.clearTimeout(timer);
                controller?.abort();
                panel.hidden = true;
                input.setAttribute('aria-expanded', 'false');
                input.removeAttribute('aria-activedescendant');
                activeIndex = -1;
            };
            const open = () => {
                panel.hidden = false;
                input.setAttribute('aria-expanded', 'true');
            };
            const money = (value) => `${Number(value || 0).toLocaleString('vi-VN')} ₫`;
            const showStatus = (message) => {
                panel.replaceChildren();
                const status = document.createElement('span');
                status.className = 'bs-search-suggestions__status';
                status.textContent = message;
                panel.appendChild(status);
                open();
            };

            const render = (products, keyword) => {
                panel.replaceChildren();
                activeIndex = -1;
                if (!products.length) {
                    showStatus('Không tìm thấy sản phẩm phù hợp.');
                    return;
                }
                products.forEach((product, index) => {
                    const link = document.createElement('a');
                    link.className = 'bs-search-suggestion';
                    link.href = `chitiet.html?id=${encodeURIComponent(product.MaSP)}`;
                    link.id = `${panelId}-option-${index}`;
                    link.setAttribute('role', 'option');

                    const image = document.createElement('img');
                    image.src = product.HinhAnh || 'HA/cc-removebg-preview.png';
                    image.alt = '';
                    image.loading = 'lazy';
                    const copy = document.createElement('span');
                    copy.className = 'bs-search-suggestion__copy';
                    const name = document.createElement('strong');
                    name.textContent = product.TenSP || 'Sản phẩm';
                    const category = document.createElement('small');
                    category.textContent = [product.ThuongHieu, product.TenDM].filter(Boolean).join(' · ') || 'Sản phẩm chính hãng';
                    const meta = document.createElement('span');
                    meta.className = 'bs-search-suggestion__meta';
                    const stock = document.createElement('b');
                    const stockNumber = Number(product.TonKho || 0);
                    stock.className = stockNumber > 0 ? '' : 'is-out';
                    stock.textContent = stockNumber > 0 ? `Còn ${stockNumber} sản phẩm` : 'Tạm hết hàng';
                    const relevance = document.createElement('span');
                    relevance.textContent = Number(product.DoPhuHop) < .9 ? 'Kết quả gần đúng' : 'Phù hợp cao';
                    meta.append(stock, relevance);
                    copy.append(name, category, meta);
                    const price = document.createElement('span');
                    price.className = 'bs-search-suggestion__price';
                    const currentPrice = document.createElement('span');
                    currentPrice.textContent = money(product.GiaBan);
                    price.appendChild(currentPrice);
                    if (Number(product.GiaGoc) > Number(product.GiaBan)) {
                        const original = document.createElement('del');
                        original.textContent = money(product.GiaGoc);
                        const discount = document.createElement('em');
                        discount.textContent = `-${Math.round((1 - Number(product.GiaBan) / Number(product.GiaGoc)) * 100)}%`;
                        price.append(original, discount);
                    }
                    link.append(image, copy, price);
                    panel.appendChild(link);
                });
                const all = document.createElement('a');
                all.className = 'bs-search-suggestions__all';
                all.href = `sanpham.html?q=${encodeURIComponent(keyword)}`;
                all.textContent = `Xem tất cả kết quả cho “${keyword}” →`;
                panel.appendChild(all);
                open();
            };

            const load = async () => {
                const keyword = input.value.trim();
                if (keyword.length < 2) { close(); return; }
                controller?.abort();
                controller = new AbortController();
                const generation = ++searchGeneration;
                showStatus('Đang tìm sản phẩm…');
                try {
                    const response = await fetch(`${window.API_BASE}/api/tim-kiem?q=${encodeURIComponent(keyword)}&limit=10&sap_xep=phu_hop`, { signal: controller.signal });
                    if (!response.ok) throw new Error('search_failed');
                    const data = await response.json();
                    if (generation !== searchGeneration || input.value.trim() !== keyword) return;
                    render(data.success && Array.isArray(data.products) ? data.products : [], keyword);
                } catch (error) {
                    if (generation === searchGeneration && error.name !== 'AbortError') showStatus('Chưa thể tải gợi ý. Nhấn Enter để tìm kiếm.');
                }
            };

            input.addEventListener('input', () => {
                close();
                panel.replaceChildren();
                if (input.value.trim().length >= 2) timer = window.setTimeout(load, 230);
            });
            input.addEventListener('focus', () => {
                if (input.value.trim().length >= 2 && panel.childElementCount) open();
            });
            input.addEventListener('keydown', (event) => {
                const options = Array.from(panel.querySelectorAll('.bs-search-suggestion'));
                if (event.key === 'Escape') { close(); return; }
                if (panel.hidden || !options.length || !['ArrowDown', 'ArrowUp', 'Enter'].includes(event.key)) return;
                if (event.key === 'Enter' && activeIndex >= 0) {
                    event.preventDefault();
                    window.location.assign(options[activeIndex].href);
                    return;
                }
                if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                    event.preventDefault();
                    options[activeIndex]?.classList.remove('is-active');
                    activeIndex = event.key === 'ArrowDown'
                        ? (activeIndex + 1) % options.length
                        : (activeIndex - 1 + options.length) % options.length;
                    options[activeIndex].classList.add('is-active');
                    options[activeIndex].scrollIntoView({ block: 'nearest' });
                    input.setAttribute('aria-activedescendant', options[activeIndex].id);
                }
            });
            document.addEventListener('pointerdown', (event) => {
                if (!form.contains(event.target)) close();
            });
        });
    }

    function searchProduct() {
        const input = document.querySelector('.bs-search__input, .search-input');
        const keyword = input?.value.trim() || '';
        if (!keyword) {
            showToast('Hãy nhập tên sản phẩm bạn muốn tìm.', 'warning');
            input?.focus();
            return;
        }
        window.location.assign(`sanpham.html?q=${encodeURIComponent(keyword)}`);
    }

    async function capNhatBadgeGioHang() {
        if (!getToken()) return;
        try {
            const data = await request('/api/gio-hang', { method: 'POST', json: {} });
            const count = Array.isArray(data.items)
                ? data.items.reduce((sum, item) => sum + Number(item.SoLuong || item.so_luong || 1), 0)
                : 0;
            document.querySelectorAll('[data-cart-count], #cart-badge-popup, #floating-cart-count').forEach((badge) => {
                badge.textContent = String(count);
                badge.hidden = count < 1;
            });
        } catch (_) {
            // Badge không phải dữ liệu thiết yếu.
        }
    }

    async function themVaoGioHang(maSP, soLuong = 1) {
        if (!getToken()) {
            showToast('Vui lòng đăng nhập để thêm sản phẩm.', 'warning');
            window.setTimeout(() => {
                const next = encodeURIComponent(`${location.pathname.split('/').pop()}${location.search}`);
                location.assign(`dangnhap.html?next=${next}`);
            }, 700);
            return false;
        }
        try {
            const data = await request('/api/gio-hang/them', {
                method: 'POST',
                json: { ma_san_pham: Number(maSP), so_luong: Number(soLuong) || 1 }
            });
            showToast(data.message || 'Đã thêm vào giỏ hàng.', 'success');
            capNhatBadgeGioHang();
            return true;
        } catch (error) {
            showToast(error.message, 'error');
            return false;
        }
    }

    async function muaNgay(maSP, soLuong = 1) {
        if (await themVaoGioHang(maSP, soLuong)) window.location.assign('giohang.html');
    }

    function setTheme(theme) {
        const normalized = theme === 'dark' ? 'dark' : 'light';
        const root = document.documentElement;
        root.dataset.theme = normalized;
        root.style.colorScheme = normalized;
        // Đồng bộ lớp legacy để các trang con cũ và giao diện mới cùng dùng
        // đúng một trạng thái sáng/tối, kể cả khi CSS dùng .dark-theme.
        root.classList.toggle('dark-theme', normalized === 'dark');
        document.body?.classList.toggle('dark-theme', normalized === 'dark');
        try {
            localStorage.setItem(THEME_KEY, normalized);
            localStorage.setItem('theme', normalized);
        } catch (_) {
            // Vẫn đổi giao diện nếu trình duyệt chặn lưu trữ cục bộ.
        }
        const themeColor = document.querySelector('meta[name="theme-color"]');
        themeColor?.setAttribute('content', normalized === 'dark' ? '#090b10' : '#edf2f8');
        document.querySelectorAll('[data-theme-icon]').forEach((node) => {
            node.textContent = normalized === 'dark' ? '☀' : '☾';
        });
        document.querySelectorAll('[data-theme-label]').forEach((node) => {
            node.textContent = normalized === 'dark' ? 'Bật giao diện sáng' : 'Bật giao diện tối';
        });
        window.dispatchEvent(new CustomEvent('badminton:theme-changed', { detail: { theme: normalized } }));
    }

    function toggleTheme() {
        setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
    }

    function injectShellStyles() {
        if (document.getElementById('bs-shell-styles')) return;
        const style = document.createElement('style');
        style.id = 'bs-shell-styles';
        style.textContent = `
            :root{--bs-red:#e94723;--bs-red-deep:#c72f16;--bs-orange:#ff6b35;--bs-ink:#2b1c17;--bs-muted:#765f56;--bs-bg:#fff8f4;--bs-card:#fffdfb;--bs-line:#ead5cc;--bs-shadow:0 16px 44px rgba(102,31,13,.12);--bs-scroll-progress:0}
            :root[data-theme="dark"]{--bs-red:#ff6b3d;--bs-red-deep:#e84a24;--bs-orange:#ff8a45;--bs-ink:#f5efeb;--bs-muted:#b8aaa2;--bs-bg:#1e1a17;--bs-card:#2a2420;--bs-line:#4a3d35;--bs-shadow:0 18px 48px rgba(0,0,0,.4)}
            .bs-visually-hidden{position:absolute!important;width:1px!important;height:1px!important;padding:0!important;margin:-1px!important;overflow:hidden!important;clip:rect(0,0,0,0)!important;white-space:nowrap!important;border:0!important}
            .header:has(.bs-header){width:100%!important;height:auto!important;min-height:0!important;float:none!important;background:color-mix(in srgb,var(--bs-card) 92%,transparent)!important;border-bottom:1px solid var(--bs-line)!important;box-shadow:none!important;position:sticky!important;top:0!important;z-index:1000!important;backdrop-filter:blur(18px);transition:background-color .28s ease,box-shadow .28s ease}
            .header:has(.bs-header).bs-shell-scrolled{background:color-mix(in srgb,var(--bs-card) 97%,transparent)!important;box-shadow:0 12px 34px rgba(79,20,8,.14)!important}.bs-header{max-width:1240px;margin:auto;min-height:72px;padding:10px 22px;display:grid;grid-template-columns:auto minmax(220px,1fr) auto;align-items:center;gap:24px;color:var(--bs-ink);font-family:"Segoe UI Variable Text","Segoe UI",Tahoma,Arial,sans-serif;transition:min-height .28s ease,padding .28s ease}.header.bs-shell-scrolled .bs-header{min-height:64px;padding-block:7px}
            .bs-brand{display:flex;align-items:center;gap:10px;color:var(--bs-ink)!important;text-decoration:none!important;white-space:nowrap}.bs-brand__mark{width:42px;height:42px;border-radius:14px;display:grid;place-items:center;color:#fff;font-size:18px;font-weight:900;background:linear-gradient(135deg,var(--bs-red),var(--bs-orange));box-shadow:0 9px 24px rgba(233,56,27,.25)}.bs-brand__text{display:grid;line-height:1}.bs-brand__text strong{font-size:15px;letter-spacing:.04em}.bs-brand__text small{font-size:10px;letter-spacing:.16em;color:var(--bs-red);margin-top:5px;font-weight:800}
            .bs-search{height:44px;display:flex;border:1px solid var(--bs-line);background:var(--bs-bg);border-radius:14px;overflow:hidden;transition:.2s}.bs-search:focus-within{border-color:var(--bs-orange);box-shadow:0 0 0 4px rgba(255,122,26,.12)}.bs-search__input{flex:1;min-width:0;border:0!important;outline:0!important;background:transparent!important;color:var(--bs-ink)!important;padding:0 16px!important;font:inherit!important;height:100%!important}.bs-search__button{width:48px;border:0;background:transparent;color:var(--bs-red);cursor:pointer;display:grid;place-items:center}.bs-search__button:hover{background:rgba(233,56,27,.08)}
            .bs-header__actions{display:flex;align-items:center;gap:6px}.bs-icon-button{position:relative;width:42px;height:42px;display:grid;place-items:center;border:1px solid transparent;border-radius:13px;background:transparent;color:var(--bs-ink);cursor:pointer;text-decoration:none!important;font:inherit}.bs-icon-button:hover,.bs-icon-button:focus-visible{background:var(--bs-bg);border-color:var(--bs-line);outline:0}.bs-icon-button svg{width:21px;height:21px}.bs-cart-count{position:absolute;right:-2px;top:-3px;min-width:18px;height:18px;border-radius:20px;padding:0 4px;display:grid;place-items:center;background:var(--bs-red);color:#fff;font-size:10px;font-weight:800;border:2px solid var(--bs-card)}.bs-cart-count[hidden]{display:none}
            .bs-notification-widget{position:relative;display:inline-flex;flex:none}.bs-notification-badge{position:absolute;right:-2px;top:-2px;min-width:17px;height:17px;padding:0 4px;display:grid;place-items:center;border:2px solid var(--bs-card);border-radius:999px;background:#ef3340;color:#fff;font-family:inherit;font-size:9px;font-weight:800;line-height:1}.bs-notification-badge[hidden]{display:none}.bs-notification-popover{position:absolute;z-index:5000;top:calc(100% + 12px);right:-8px;width:min(360px,calc(100vw - 24px));overflow:hidden;border:1px solid var(--bs-line);border-radius:18px;background:var(--bs-card);color:var(--bs-ink);box-shadow:var(--bs-shadow);animation:bs-notice-in .18s ease-out}.bs-notification-popover[hidden]{display:none}.bs-notification-popover__head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:15px 17px;border-bottom:1px solid var(--bs-line)}.bs-notification-popover__head strong{font-size:14px}.bs-notification-popover__head span{color:var(--bs-muted);font-size:11px}.bs-notification-list{max-height:min(360px,55vh);overflow:auto;overscroll-behavior:contain;padding:7px}.bs-notification-item{display:block;padding:11px 12px;border-radius:12px;color:var(--bs-ink)!important;text-decoration:none!important;transition:background .16s ease}.bs-notification-item:hover{background:var(--bs-bg)}.bs-notification-item.is-unread{background:color-mix(in srgb,var(--bs-red) 8%,var(--bs-card))}.bs-notification-item strong{display:block;margin-bottom:4px;font-size:12px;line-height:1.4}.bs-notification-item p{display:-webkit-box;margin:0;color:var(--bs-muted);font-size:11px;line-height:1.45;overflow:hidden;-webkit-box-orient:vertical;-webkit-line-clamp:2}.bs-notification-empty{margin:0;padding:24px 12px;color:var(--bs-muted);font-size:12px;text-align:center}.bs-notification-more{display:block;padding:12px;border-top:1px solid var(--bs-line);color:var(--bs-red)!important;font-size:12px;font-weight:800;text-align:center;text-decoration:none!important}.bs-notification-more:hover{background:var(--bs-bg)}@keyframes bs-notice-in{from{opacity:0;transform:translateY(-5px)}to{opacity:1;transform:translateY(0)}}
            .bs-user{position:relative}.bs-user summary{list-style:none}.bs-user summary::-webkit-details-marker{display:none}.bs-user-menu{position:absolute;right:0;top:calc(100% + 10px);width:260px;padding:10px;background:var(--bs-card);border:1px solid var(--bs-line);border-radius:18px;box-shadow:var(--bs-shadow);z-index:1200}.bs-user-menu__identity{padding:10px 12px 12px;border-bottom:1px solid var(--bs-line);margin-bottom:6px}.bs-user-menu__identity strong,.bs-user-menu__identity span{display:block;overflow:hidden;text-overflow:ellipsis}.bs-user-menu__identity span{font-size:12px;color:var(--bs-muted);margin-top:3px}.bs-user-menu a,.bs-user-menu button{width:100%;min-height:40px;display:flex;align-items:center;gap:9px;padding:8px 11px;border:0;border-radius:10px;background:transparent;color:var(--bs-ink)!important;text-decoration:none!important;font:600 13px/1.2 inherit;cursor:pointer;text-align:left}.bs-user-menu a:hover,.bs-user-menu button:hover{background:var(--bs-bg);color:var(--bs-red)!important}.bs-user-menu .bs-user-menu__danger{color:#c62d19!important}
            #menu:has(.bs-nav){width:100%!important;height:auto!important;float:none!important;background:color-mix(in srgb,var(--bs-card) 96%,transparent)!important;border-bottom:1px solid var(--bs-line)!important;position:sticky!important;top:var(--bs-header-height,72px)!important;z-index:950!important;margin:0!important;padding:0!important;box-shadow:0 10px 28px rgba(80,21,8,.09)!important;backdrop-filter:blur(18px)}
            .bs-nav{max-width:1240px;margin:auto;display:flex;align-items:center;padding:0 22px;font-family:"Segoe UI Variable Text","Segoe UI",Tahoma,Arial,sans-serif}
            .bs-nav__links{display:flex;align-items:center;gap:4px;list-style:none!important;margin:0!important;padding:5px 0!important}
            .bs-nav__links>li{float:none!important;position:relative!important;margin:0!important;padding:0!important}
            .bs-nav__links>li>a,.bs-nav__products>details>summary{position:relative;display:flex!important;align-items:center!important;justify-content:center!important;gap:8px;min-height:46px!important;padding:0 15px!important;border:0!important;border-radius:0;color:var(--bs-ink)!important;text-decoration:none!important;font-size:12px!important;font-weight:750!important;line-height:1!important;letter-spacing:.025em!important;background:transparent!important;cursor:pointer;list-style:none}
            .bs-nav__products>details>summary::-webkit-details-marker{display:none}.bs-nav__products>details>summary::marker{content:""}.bs-nav__products>details>summary::after{content:"";width:6px;height:6px;margin-top:-3px;border-right:1.5px solid currentColor;border-bottom:1.5px solid currentColor;transform:rotate(45deg);transition:.2s}.bs-nav__products>details[open]>summary::after{margin-top:3px;transform:rotate(225deg)}
            .bs-nav__links>li>a::before,.bs-nav__products>details>summary::before{content:"";position:absolute;left:14px;right:14px;bottom:2px;height:2px;border-radius:3px;background:var(--bs-red);transform:scaleX(0);transition:transform .22s ease}.bs-nav__links>li>a:hover,.bs-nav__links>li>a[aria-current="page"],.bs-nav__products>details[open]>summary,.bs-nav__products>details>summary[aria-current="page"]{background:transparent!important;color:var(--bs-red)!important}.bs-nav__links>li>a:hover::before,.bs-nav__links>li>a[aria-current="page"]::before,.bs-nav__products>details[open]>summary::before,.bs-nav__products>details>summary[aria-current="page"]::before{transform:scaleX(1)}
            .bs-nav__catalog{position:absolute;left:0;top:calc(100% + 8px);width:min(760px,calc(100vw - 32px));padding:18px;border:1px solid var(--bs-line);border-radius:20px;background:var(--bs-card);color:var(--bs-ink);box-shadow:var(--bs-shadow);z-index:1200}
            .bs-nav__catalog-head{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:12px;padding:0 4px 12px;border-bottom:1px solid var(--bs-line)}.bs-nav__catalog-head strong{font-size:13px}.bs-nav__catalog-head a,#menu .bs-nav__catalog-head a{display:inline-flex!important;min-height:auto!important;height:auto!important;padding:4px 0!important;background:transparent!important;color:var(--bs-red)!important;font-size:11px!important;font-weight:800!important;text-decoration:none!important}
            .bs-nav__catalog-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.bs-nav__catalog-grid a,#menu .bs-nav__catalog-grid a{min-height:50px!important;height:auto!important;display:flex!important;align-items:center!important;justify-content:space-between!important;padding:10px 12px!important;border:1px solid transparent!important;border-radius:12px!important;background:var(--bs-bg)!important;color:var(--bs-ink)!important;font-size:12px!important;font-weight:700!important;line-height:1.35!important;text-decoration:none!important;text-transform:none!important;white-space:normal!important;transition:all 0.18s ease}.bs-nav__catalog-grid a span:first-child,#menu .bs-nav__catalog-grid a span:first-child{display:inline!important;color:inherit!important;font-size:inherit!important;font-weight:inherit!important;opacity:1!important;visibility:visible!important}.bs-nav__catalog-grid a:hover,.bs-nav__catalog-grid a[aria-current="page"],#menu .bs-nav__catalog-grid a:hover,#menu .bs-nav__catalog-grid a[aria-current="page"]{border-color:var(--bs-line)!important;background:color-mix(in srgb,var(--bs-bg) 65%,var(--bs-orange))!important;color:var(--bs-red)!important;transform:translateY(-1px)}
            .bs-cat-badge{font-size:9px;padding:2px 6px;border-radius:8px;background:var(--bs-red);color:#fff;font-weight:800;text-transform:uppercase}
            .bs-mobile-toggle{display:none;margin-left:auto;border:1px solid var(--bs-line);border-radius:10px;background:var(--bs-bg);color:var(--bs-ink);padding:8px 12px;font-weight:800}
            #cuoitrang:has(.bs-footer){box-sizing:border-box;width:100%!important;max-width:100%;min-width:0;height:auto!important;float:none!important;margin:0!important;overflow-x:clip;background:#24100b!important;color:#ffece4!important;font-family:"Segoe UI Variable Text","Segoe UI",Tahoma,Arial,sans-serif}.bs-footer{box-sizing:border-box;width:100%;min-width:0;padding:48px 22px 20px}.bs-footer__grid{box-sizing:border-box;width:min(100%,1200px);min-width:0;margin:auto;display:grid;grid-template-columns:minmax(0,1.35fr) repeat(3,minmax(0,1fr));gap:clamp(16px,3vw,38px)}.bs-footer__grid>section{min-width:0;overflow-wrap:anywhere}.bs-footer h2,.bs-footer h3{color:#fff!important;margin:0 0 15px!important}.bs-footer h2{font-size:19px}.bs-footer h3{font-size:13px;letter-spacing:.08em;text-transform:uppercase}.bs-footer p{color:#d8bdb4!important;line-height:1.7!important;font-size:13px!important}.bs-footer ul{padding:0!important;margin:0!important;list-style:none!important}.bs-footer li{margin:9px 0!important;font-size:13px!important;line-height:1.55!important;color:#d8bdb4}.bs-footer__dot{display:inline-block;width:7px;height:7px;margin-right:8px;border-radius:50%;background:#2fd47a;box-shadow:0 0 0 3px rgba(47,212,122,.18);vertical-align:middle}.bs-footer a{color:#e9d1c8!important;text-decoration:none!important;font-size:13px!important}.bs-footer a:hover{color:#ff9560!important}.bs-footer__bottom{box-sizing:border-box;width:min(100%,1200px);min-width:0;margin:34px auto 0;padding-top:18px;border-top:1px solid rgba(255,255,255,.12);display:flex;justify-content:space-between;gap:20px;font-size:12px;color:#b99c92;flex-wrap:wrap}
            .bs-toast-region{position:fixed;right:18px;top:18px;z-index:10000;display:grid;gap:10px;width:min(360px,calc(100vw - 36px));pointer-events:none}.bs-toast{display:grid;grid-template-columns:26px 1fr;align-items:center;gap:10px;padding:13px 15px;background:var(--bs-card);color:var(--bs-ink);border:1px solid var(--bs-line);border-left:4px solid #4188d4;border-radius:13px;box-shadow:var(--bs-shadow);font:600 13px/1.45 "Segoe UI Variable Text","Segoe UI",Tahoma,Arial,sans-serif;opacity:0;transform:translateY(-10px);transition:.22s}.bs-toast.is-visible{opacity:1;transform:none}.bs-toast--success{border-left-color:#27945c}.bs-toast--error{border-left-color:#d82d1a}.bs-toast--warning{border-left-color:#ef8c19}.bs-toast__icon{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;background:var(--bs-bg);font-weight:900}
            .bs-scroll-progress{position:fixed;inset:0 auto auto 0;z-index:20000;width:100%;height:4px;pointer-events:none;transform:scaleX(var(--bs-scroll-progress));transform-origin:left center;background:linear-gradient(90deg,var(--bs-red),var(--bs-orange),#ffd166);box-shadow:0 0 16px rgba(255,96,34,.55);transition:transform .08s linear}.bs-scroll-progress::after{content:"";position:absolute;right:-2px;top:-3px;width:10px;height:10px;border-radius:50%;background:#fff4cf;box-shadow:0 0 15px var(--bs-orange)}
            .bs-back-to-top{position:fixed;right:22px;bottom:22px;z-index:9000;width:50px;height:50px;display:grid;place-items:center;border:1px solid rgba(255,255,255,.32);border-radius:50%;background:linear-gradient(135deg,var(--bs-red),var(--bs-orange));color:#fff;font-size:22px;font-weight:900;box-shadow:0 14px 30px rgba(143,34,12,.3);cursor:pointer;opacity:0;visibility:hidden;transform:translateY(14px) scale(.88);transition:opacity .28s,transform .34s cubic-bezier(.2,.8,.2,1),visibility .28s,box-shadow .28s}.bs-back-to-top::before{content:"";position:absolute;inset:-5px;z-index:-1;border-radius:50%;background:conic-gradient(var(--bs-orange) calc(var(--bs-scroll-progress) * 1turn),color-mix(in srgb,var(--bs-line) 78%,transparent) 0)}.bs-back-to-top.is-visible{opacity:1;visibility:visible;transform:none}.bs-back-to-top:hover{transform:translateY(-5px) scale(1.06);box-shadow:0 18px 38px rgba(143,34,12,.4)}
            .bs-back-to-top{position:fixed;right:24px;bottom:24px;z-index:9990;width:52px;height:52px;display:grid;place-items:center;border:none;border-radius:50%;background:rgba(20,15,13,.88);color:#fff;font-size:22px;font-weight:900;box-shadow:0 14px 36px rgba(0,0,0,.35),0 0 20px rgba(255,107,61,.25);cursor:pointer;opacity:0;visibility:hidden;transform:translateY(16px) scale(.88);transition:opacity .28s,transform .34s cubic-bezier(.2,.8,.2,1),visibility .28s,box-shadow .28s;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}.bs-back-to-top.is-visible{opacity:1;visibility:visible;transform:none}.bs-back-to-top:hover{transform:translateY(-4px) scale(1.08);box-shadow:0 18px 44px rgba(233,56,27,.45)}.bs-b2t-svg{position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg);pointer-events:none}.bs-b2t-bg{fill:none;stroke:rgba(255,255,255,.14);stroke-width:3.5}.bs-b2t-bar{fill:none;stroke:#ff7a1a;stroke-width:3.5;stroke-linecap:round;stroke-dasharray:125.66;stroke-dashoffset:125.66;transition:stroke-dashoffset .08s linear}.bs-b2t-icon{position:relative;z-index:2;font-size:20px;font-weight:900;line-height:1;transition:transform .2s ease;color:#fff}.bs-back-to-top:hover .bs-b2t-icon{transform:translateY(-2px);color:#ff9e66}
            .bs-reveal{opacity:0;transform:translate3d(0,28px,0) scale(.985);filter:blur(3px);transition:opacity .62s cubic-bezier(.2,.8,.2,1),transform .62s cubic-bezier(.2,.8,.2,1),filter .62s ease;transition-delay:var(--bs-reveal-delay,0ms);will-change:opacity,transform}.bs-reveal.bs-reveal--left{transform:translate3d(-28px,0,0)}.bs-reveal.is-revealed{opacity:1;transform:none;filter:none}
            .bs-ripple-host{position:relative!important;overflow:hidden!important}.bs-ripple-ink{position:absolute;z-index:10;width:12px;height:12px;border-radius:50%;pointer-events:none;background:rgba(255,255,255,.48);transform:translate(-50%,-50%) scale(0);animation:bsRipple .62s ease-out forwards}.bs-ripple-host--soft .bs-ripple-ink{background:rgba(233,56,27,.2)}
            .bs-ambient-layer{position:fixed;inset:0;z-index:940;pointer-events:none;opacity:.78;transition:opacity .35s}.bs-ambient-layer[hidden]{display:none}.bs-ambient-action.is-active{border-color:color-mix(in srgb,var(--bs-orange) 55%,var(--bs-line));background:color-mix(in srgb,var(--bs-orange) 12%,var(--bs-bg));color:var(--bs-red)}.bs-ambient-action span{font-size:18px;line-height:1}
            #menu .bs-nav__links>li>a,#menu .bs-nav__products>details>summary{color:var(--bs-ink)!important}#menu .bs-nav__links>li>a:hover,#menu .bs-nav__links>li>a[aria-current="page"],#menu .bs-nav__products>details[open]>summary,#menu .bs-nav__products>details>summary[aria-current="page"]{color:var(--bs-red)!important}
            :where(.primary-button,.soft-button,.admin-primary,.admin-topbar__actions button,.account-tabs button,.admin-nav button,.bs-nav__links>li>a,.bs-nav__products summary){transition:transform .22s ease,box-shadow .28s ease,background-color .22s ease,border-color .22s ease!important}:where(.primary-button,.soft-button,.admin-primary,.admin-topbar__actions button,.account-tabs button,.admin-nav button):hover{transform:translateY(-2px);box-shadow:0 11px 25px rgba(203,52,19,.18)}
            @keyframes bsRipple{to{opacity:0;transform:translate(-50%,-50%) scale(18)}}
            @media(hover:hover) and (pointer:fine){.bs-depth-card{transition:transform .32s cubic-bezier(.2,.8,.2,1),box-shadow .32s ease,border-color .32s ease}.bs-depth-card:hover{transform:translateY(-5px);box-shadow:0 20px 42px rgba(90,25,10,.16);border-color:color-mix(in srgb,var(--bs-line) 45%,var(--bs-orange))!important}}
            /* Styling cho Chi tiết sản phẩm & Breadcrumb */
            .bs-breadcrumb{max-width:1320px;margin:18px auto 0;padding:12px 20px;border-radius:14px;background:var(--bs-card);border:1px solid var(--bs-line);font-size:13px;color:var(--bs-muted)}.bs-breadcrumb__inner{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.bs-breadcrumb__item{color:var(--bs-ink)!important;text-decoration:none!important;font-weight:600}.bs-breadcrumb__item:hover{color:var(--bs-red)!important}.bs-breadcrumb__item--active{color:var(--bs-red)!important;font-weight:750}.bs-breadcrumb__sep{color:var(--bs-muted);font-size:12px}
            .bs-product-meta{display:flex;align-items:center;gap:12px;margin:12px 0 16px;font-size:13px;color:var(--bs-muted);flex-wrap:wrap}.bs-rating-stars{display:flex;align-items:center;gap:4px;color:var(--bs-ink);font-weight:750}.bs-review-count{color:var(--bs-muted);font-weight:400;font-size:12px}.bs-stock-badge{color:#27945c;font-weight:750;background:rgba(39,148,92,.1);padding:3px 10px;border-radius:20px;font-size:12px}
            .bs-price-card{display:flex;align-items:baseline;gap:14px;margin:16px 0 20px;flex-wrap:wrap;padding:16px 20px;background:linear-gradient(135deg,rgba(233,56,27,.05),rgba(255,122,26,.08));border-radius:16px;border:1px solid rgba(233,56,27,.15)}.bs-price-main{font-size:2rem;font-weight:900;color:var(--bs-red);letter-spacing:-.02em}.bs-price-orig{font-size:1.1rem;color:var(--bs-muted);text-decoration:line-through;font-weight:600}.bs-save-badge{background:var(--bs-red);color:#fff;font-size:11px;font-weight:800;padding:4px 10px;border-radius:20px;text-transform:uppercase}
            .bs-spec-picker{margin:20px 0;display:grid;gap:16px}.bs-picker-group label{display:block;font-size:13px;font-weight:750;color:var(--bs-ink);margin-bottom:8px}.bs-chips{display:flex;gap:8px;flex-wrap:wrap}.bs-chip{padding:8px 14px;border:1px solid var(--bs-line);border-radius:12px;background:var(--bs-bg);color:var(--bs-ink);font-size:12px;font-weight:650;cursor:pointer;transition:.18s}.bs-chip:hover,.bs-chip.active{border-color:var(--bs-red);background:var(--bs-red);color:#fff;box-shadow:0 4px 14px rgba(233,56,27,.25)}.bs-qty-stepper{display:inline-flex;align-items:center;border:1px solid var(--bs-line);border-radius:12px;background:var(--bs-card);overflow:hidden}.bs-qty-btn{width:38px;height:38px;border:0;background:transparent;color:var(--bs-ink);font-size:16px;font-weight:800;cursor:pointer}.bs-qty-btn:hover{background:var(--bs-bg)}.bs-qty-input{width:46px;height:38px;border:0!important;text-align:center;font-weight:800;font-size:14px;color:var(--bs-ink)}
            .bs-detail-tabs-section{margin-top:38px;padding-top:24px;border-top:1px solid var(--bs-line)}.bs-detail-tabs{display:flex;gap:8px;border-bottom:2px solid var(--bs-line);margin-bottom:24px;overflow-x:auto}.bs-tab-btn{padding:12px 20px;border:0;background:transparent;color:var(--bs-muted);font-size:14px;font-weight:750;cursor:pointer;border-bottom:3px solid transparent;margin-bottom:-2px;white-space:nowrap;transition:.2s}.bs-tab-btn:hover,.bs-tab-btn.active{color:var(--bs-red);border-bottom-color:var(--bs-red)}.bs-tab-content{display:none;padding:10px 4px;line-height:1.75;color:var(--bs-ink)}.bs-tab-content.active{display:block}.bs-specs-table{width:100%;border-collapse:collapse;margin-top:12px}.bs-specs-table td{padding:12px 16px;border-bottom:1px solid var(--bs-line);font-size:13px}.bs-specs-table td:first-child{font-weight:750;width:30%;color:var(--bs-muted);background:var(--bs-bg);border-radius:8px 0 0 8px}.bs-warranty-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:18px;margin-top:16px}.bs-warranty-card{padding:20px;border:1px solid var(--bs-line);border-radius:16px;background:var(--bs-bg);text-align:left}.bs-warranty-icon{font-size:28px;display:block;margin-bottom:10px}.bs-reviews-overview{display:flex;gap:32px;align-items:center;padding:24px;background:var(--bs-bg);border-radius:20px;margin-bottom:24px;flex-wrap:wrap}.bs-reviews-score{text-align:center}.bs-reviews-score strong{font-size:3rem;line-height:1;color:var(--bs-red)}.bs-stars{color:#ffb400;font-size:18px;margin:4px 0}.bs-reviews-bars{flex:1;min-width:240px;display:grid;gap:6px}.bs-bar-row{display:flex;align-items:center;gap:10px;font-size:12px}.bs-bar-track{flex:1;height:8px;background:var(--bs-line);border-radius:10px;overflow:hidden}.bs-bar-fill{height:100%;background:var(--bs-red);border-radius:10px}.bs-review-item{padding:18px 0;border-bottom:1px solid var(--bs-line)}.bs-review-user{display:flex;align-items:center;gap:10px;margin-bottom:6px}.bs-verified{font-size:11px;color:#27945c;font-weight:750;background:rgba(39,148,92,.1);padding:2px 8px;border-radius:10px}.bs-review-date{font-size:11px;color:var(--bs-muted);margin-top:6px;display:block}
            @media(max-width:820px){.bs-header{grid-template-columns:1fr auto;gap:8px;padding:9px 14px}.bs-brand__text{display:none}.bs-search{grid-row:2;grid-column:1/-1}.bs-nav{padding:0 14px;display:block}.bs-mobile-toggle{display:block;margin:7px 0 7px auto}.bs-nav__links{display:none;flex-direction:column;align-items:stretch;padding-bottom:9px!important}.bs-nav.is-open .bs-nav__links{display:flex}.bs-nav__links>li{width:100%}.bs-nav__links>li>a,.bs-nav__products>details>summary{min-height:42px!important;border-radius:9px;justify-content:space-between!important}.bs-nav__catalog{position:static;width:100%;margin:5px 0 9px;padding:12px;box-shadow:none}.bs-nav__catalog-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.bs-nav__catalog-grid a{min-height:42px!important}.bs-footer__grid{grid-template-columns:repeat(2,minmax(0,1fr))}.bs-footer__bottom{display:block}.bs-footer__bottom span{display:block;margin-top:8px}}
            @media(max-width:520px){.bs-header__actions .bs-theme-action{display:none}.bs-footer__grid{grid-template-columns:1fr}.bs-footer{padding-top:36px}.bs-user-menu{position:fixed;right:12px;top:70px;width:calc(100vw - 24px)}}
            @media(prefers-reduced-motion:reduce){.bs-toast,.bs-search,.bs-reveal,.bs-depth-card,.bs-back-to-top{transition:none!important}.bs-reveal{opacity:1!important;transform:none!important;filter:none!important}.bs-scroll-progress{transition:none!important}.bs-ripple-ink,.bs-ambient-layer{display:none!important}}
        `;
        document.head.appendChild(style);
    }

    const icons = {
        search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.6-3.6"></path></svg>',
        cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 4h2l2.2 10.2a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 2-1.6L20 8H7"></path><circle cx="10" cy="20" r="1"></circle><circle cx="18" cy="20" r="1"></circle></svg>',
        user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="8" r="4"></circle><path d="M4 21a8 8 0 0 1 16 0"></path></svg>',
        bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"></path><path d="M10 21h4"></path></svg>'
    };

    function setupStickyShell() {
        const header = document.querySelector('.header:has(.bs-header)');
        if (header) {
            const syncHeight = () => document.documentElement.style.setProperty(
                '--bs-header-height', `${Math.ceil(header.getBoundingClientRect().height)}px`
            );
            syncHeight();
            if (!header.dataset.stickyObserved) {
                header.dataset.stickyObserved = 'true';
                new ResizeObserver(syncHeight).observe(header);
            }
        }
    }

    function setupAmbientEffect() {
        const buttons = document.querySelectorAll('[data-ambient-toggle]');
        const saved = localStorage.getItem('badminton_ambient');
        const enabled = saved === 'true';
        if (window.__badmintonAmbient) {
            window.__badmintonAmbient.setEnabled(enabled);
            buttons.forEach((button) => window.__badmintonAmbient.bind(button));
            return;
        }
        const canvas = document.createElement('canvas');
        canvas.className = 'bs-ambient-layer';
        canvas.setAttribute('aria-hidden', 'true');
        document.body.appendChild(canvas);
        const context = canvas.getContext('2d');
        const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        let active = enabled && !reduceMotion;
        let particles = [];
        let frame = 0;
        const resize = () => {
            const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
            canvas.width = Math.round(innerWidth * ratio);
            canvas.height = Math.round(innerHeight * ratio);
            canvas.style.width = `${innerWidth}px`;
            canvas.style.height = `${innerHeight}px`;
            context.setTransform(ratio, 0, 0, ratio, 0, 0);
            const count = Math.max(24, Math.min(58, Math.round(innerWidth / 28)));
            particles = Array.from({ length: count }, () => ({
                x: Math.random() * innerWidth, y: Math.random() * innerHeight,
                r: 1.1 + Math.random() * 3.2, speed: .18 + Math.random() * .48,
                drift: -.16 + Math.random() * .32, alpha: .2 + Math.random() * .38,
                phase: Math.random() * Math.PI * 2
            }));
        };
        const draw = () => {
            context.clearRect(0, 0, innerWidth, innerHeight);
            if (active && !document.hidden) {
                const dark = document.documentElement.dataset.theme === 'dark';
                particles.forEach((particle) => {
                    particle.y += particle.speed; particle.x += particle.drift + Math.sin(particle.y * .012 + particle.phase) * .08;
                    if (particle.y > innerHeight + 8) { particle.y = -8; particle.x = Math.random() * innerWidth; }
                    context.save();
                    context.translate(particle.x, particle.y);
                    context.strokeStyle = dark ? `rgba(255,255,255,${particle.alpha})` : `rgba(225,111,63,${particle.alpha * .72})`;
                    context.lineWidth = Math.max(.7, particle.r * .28);
                    if (particle.r > 2.2) {
                        context.beginPath();
                        for (let arm = 0; arm < 3; arm += 1) {
                            const angle = arm * Math.PI / 3;
                            context.moveTo(-Math.cos(angle) * particle.r, -Math.sin(angle) * particle.r);
                            context.lineTo(Math.cos(angle) * particle.r, Math.sin(angle) * particle.r);
                        }
                        context.stroke();
                    } else {
                        context.beginPath(); context.arc(0, 0, particle.r * .52, 0, Math.PI * 2); context.fillStyle = context.strokeStyle; context.fill();
                    }
                    context.restore();
                });
            }
            frame = requestAnimationFrame(draw);
        };
        const syncButtons = () => document.querySelectorAll('[data-ambient-toggle]').forEach((button) => {
            button.classList.toggle('is-active', active);
            button.setAttribute('aria-pressed', String(active));
            button.title = active ? 'Tắt hiệu ứng hạt tuyết' : 'Bật hiệu ứng hạt tuyết';
            button.setAttribute('aria-label', button.title);
        });
        const setEnabled = (next) => { active = Boolean(next) && !reduceMotion; canvas.hidden = !active; syncButtons(); };
        const bind = (button) => {
            if (button.dataset.ambientReady) return;
            button.dataset.ambientReady = 'true';
            button.addEventListener('click', () => {
                localStorage.setItem('badminton_ambient', String(!active));
                setEnabled(!active);
            });
            syncButtons();
        };
        window.__badmintonAmbient = { bind, setEnabled };
        buttons.forEach(bind);
        resize(); setEnabled(enabled); window.addEventListener('resize', resize, { passive: true }); draw();
        window.addEventListener('pagehide', () => cancelAnimationFrame(frame), { once: true });
    }

    function setupExperienceEffects() {
        const root = document.documentElement;
        const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        const syncLegacyThemeClass = () => {
            const dark = root.dataset.theme === 'dark';
            root.classList.toggle('dark-theme', dark);
            document.body?.classList.toggle('dark-theme', dark);
        };
        syncLegacyThemeClass();
        if (!document.body.classList.contains('admin-body')) setupAmbientEffect();
        if (!root.dataset.bsThemeObserverReady) {
            root.dataset.bsThemeObserverReady = 'true';
            new MutationObserver(syncLegacyThemeClass).observe(root, {
                attributes: true,
                attributeFilter: ['data-theme']
            });
        }

        if (!document.getElementById('bsScrollProgress')) {
            const progress = document.createElement('div');
            progress.id = 'bsScrollProgress';
            progress.className = 'bs-scroll-progress';
            progress.setAttribute('aria-hidden', 'true');
            document.body.appendChild(progress);
        }

        document.querySelectorAll('.sport-back-to-top, .to-top').forEach(node => node.remove());
        if (!document.getElementById('bsBackToTop')) {
            const b2t = document.createElement('button');
            b2t.id = 'bsBackToTop';
            b2t.type = 'button';
            b2t.className = 'bs-back-to-top';
            b2t.style.setProperty('position', 'fixed', 'important');
            b2t.setAttribute('aria-label', 'Cuộn lên đầu trang');
            b2t.setAttribute('title', 'Cuộn lên đầu trang');
            b2t.innerHTML = `
                <svg viewBox="0 0 48 48" class="bs-b2t-svg" aria-hidden="true">
                    <circle class="bs-b2t-bg" cx="24" cy="24" r="20" />
                    <circle class="bs-b2t-bar" cx="24" cy="24" r="20" />
                </svg>
                <span class="bs-b2t-icon" aria-hidden="true">↑</span>
            `;
            b2t.addEventListener('click', () => {
                window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
            });
            document.body.appendChild(b2t);
        }

        if (!root.dataset.bsScrollReady) {
            root.dataset.bsScrollReady = 'true';
            let ticking = false;
            const updateScrollState = () => {
                ticking = false;
                const max = Math.max(root.scrollHeight - window.innerHeight, 1);
                const progress = Math.max(0, Math.min(window.scrollY / max, 1));
                root.style.setProperty('--bs-scroll-progress', progress.toFixed(4));
                document.querySelectorAll('.header:has(.bs-header), .site-header').forEach((header) => {
                    header.classList.toggle('bs-shell-scrolled', window.scrollY > 12);
                });
                const b2t = document.getElementById('bsBackToTop');
                if (b2t) {
                    b2t.classList.toggle('is-visible', window.scrollY > Math.min(360, window.innerHeight * 0.45));
                    const bar = b2t.querySelector('.bs-b2t-bar');
                    if (bar) {
                        const perimeter = 2 * Math.PI * 20; // ~125.66
                        bar.style.strokeDashoffset = String(perimeter * (1 - progress));
                    }
                }
            };
            const requestUpdate = () => {
                if (!ticking) {
                    ticking = true;
                    requestAnimationFrame(updateScrollState);
                }
            };
            window.addEventListener('scroll', requestUpdate, { passive: true });
            window.addEventListener('resize', requestUpdate, { passive: true });
            requestUpdate();
        }

        // Shared card and button motion is managed by ui-motion.js.
    }

    function enhanceDetailPage() {
        const detailBox = document.querySelector('.trung-bay-san-pham') || document.querySelector('.container-san-pham');
        if (!detailBox) return;

        // 1. Dynamic Breadcrumbs
        if (!document.querySelector('.bs-breadcrumb')) {
            const pageName = decodeURIComponent(window.location.pathname.split('/').pop() || '');
            let catName = 'Vợt Cầu Lông';
            let catLink = 'sanpham.html?danh_muc=1';
            if (pageName.includes('giày') || pageName.startsWith('b ')) { catName = 'Giày Cầu Lông'; catLink = 'sanpham.html?danh_muc=2'; }
            else if (pageName.includes('áo') || pageName.startsWith('c ')) { catName = 'Áo Cầu Lông'; catLink = 'sanpham.html?danh_muc=3'; }
            else if (pageName.includes('váy') || pageName.startsWith('d ')) { catName = 'Váy Cầu Lông'; catLink = 'sanpham.html?danh_muc=4'; }
            else if (pageName.includes('phụ kiện') || pageName.startsWith('e ')) { catName = 'Phụ Kiện Cầu Lông'; catLink = 'sanpham.html?danh_muc=8'; }
            else if (pageName.includes('quần') || pageName.startsWith('f ')) { catName = 'Quần Cầu Lông'; catLink = 'sanpham.html?danh_muc=5'; }
            else if (pageName.includes('túi') || pageName.startsWith('g ')) { catName = 'Túi Vợt Cầu Lông'; catLink = 'sanpham.html?danh_muc=6'; }
            else if (pageName.includes('balo') || pageName.startsWith('h ')) { catName = 'Balo Cầu Lông'; catLink = 'sanpham.html?danh_muc=7'; }

            const titleEl = detailBox.querySelector('h2');
            const prodTitle = titleEl ? titleEl.textContent.trim() : 'Chi tiết sản phẩm';

            const breadcrumbNode = document.createElement('nav');
            breadcrumbNode.className = 'bs-breadcrumb';
            breadcrumbNode.setAttribute('aria-label', 'Đường dẫn');
            breadcrumbNode.innerHTML = `
                <div class="bs-breadcrumb__inner">
                    <a href="trangchu.html" class="bs-breadcrumb__item">🏠 Trang chủ</a>
                    <span class="bs-breadcrumb__sep">›</span>
                    <a href="sanpham.html" class="bs-breadcrumb__item">Sản phẩm</a>
                    <span class="bs-breadcrumb__sep">›</span>
                    <a href="${catLink}" class="bs-breadcrumb__item">${catName}</a>
                    <span class="bs-breadcrumb__sep">›</span>
                    <span class="bs-breadcrumb__item bs-breadcrumb__item--active">${prodTitle}</span>
                </div>
            `;
            detailBox.parentNode.insertBefore(breadcrumbNode, detailBox);
        }

        // 2. Product Meta & Dynamic Price Display
        const infoContainer = detailBox.querySelector('.thong-tin-san-pham-container');
        if (infoContainer) {
            if (!infoContainer.querySelector('.bs-product-meta')) {
                const metaDiv = document.createElement('div');
                metaDiv.className = 'bs-product-meta';
                metaDiv.innerHTML = `
                    <div class="bs-rating-stars">
                        <span style="color:#ffb400">★★★★★</span>
                        <strong>4.9/5</strong>
                        <span class="bs-review-count">(128 Đánh giá)</span>
                    </div>
                    <span class="bs-meta-divider">•</span>
                    <span class="bs-sold-count">Đã bán 350+</span>
                    <span class="bs-meta-divider">•</span>
                    <span class="bs-stock-badge">🟢 Còn hàng - Giao hỏa tốc</span>
                `;
                const h2 = infoContainer.querySelector('h2');
                if (h2 && h2.nextSibling) {
                    infoContainer.insertBefore(metaDiv, h2.nextSibling);
                }
            }

            const priceP = infoContainer.querySelector('p[style*="color:red"], p > b');
            if (priceP && !infoContainer.querySelector('.bs-price-card')) {
                const priceText = priceP.textContent.trim();
                const numMatch = priceText.match(/[\d.]+/);
                if (numMatch) {
                    const numVal = parseInt(numMatch[0].replace(/\./g, ''), 10);
                    if (numVal > 0) {
                        const origVal = Math.round(numVal * 1.15 / 10000) * 10000;
                        const saveVal = origVal - numVal;
                        const priceCard = document.createElement('div');
                        priceCard.className = 'bs-price-card';
                        priceCard.innerHTML = `
                            <div class="bs-price-main">${priceText}</div>
                            <div class="bs-price-orig">${origVal.toLocaleString('vi-VN')} ₫</div>
                            <span class="bs-save-badge">Tiết kiệm ${saveVal.toLocaleString('vi-VN')} ₫ (-13%)</span>
                        `;
                        priceP.replaceWith(priceCard);
                    }
                }
            }

            // Spec Option Picker & Stepper Quantity
            if (!infoContainer.querySelector('.bs-spec-picker')) {
                const pickerDiv = document.createElement('div');
                pickerDiv.className = 'bs-spec-picker';
                pickerDiv.innerHTML = `
                    <div class="bs-picker-group">
                        <label>Phân loại / Trọng lượng:</label>
                        <div class="bs-chips">
                            <button type="button" class="bs-chip active">4U / G5 (Tiêu chuẩn)</button>
                            <button type="button" class="bs-chip">3U / G5 (Nặng tay)</button>
                            <button type="button" class="bs-chip">5U / G6 (Siêu nhẹ)</button>
                        </div>
                    </div>
                    <div class="bs-picker-group">
                        <label>Mức căng cước:</label>
                        <div class="bs-chips">
                            <button type="button" class="bs-chip active">Khung vợt (Chưa căng)</button>
                            <button type="button" class="bs-chip">10.5 kg (Người mới)</button>
                            <button type="button" class="bs-chip">11.0 kg (Nâng cao)</button>
                        </div>
                    </div>
                    <div class="bs-picker-group">
                        <label>Số lượng:</label>
                        <div class="bs-qty-stepper">
                            <button type="button" class="bs-qty-btn" data-action="minus">-</button>
                            <input type="number" class="bs-qty-input" value="1" min="1" max="99" readonly>
                            <button type="button" class="bs-qty-btn" data-action="plus">+</button>
                        </div>
                    </div>
                `;
                const actionContainer = infoContainer.querySelector('.nut-thao-tac');
                if (actionContainer) {
                    infoContainer.insertBefore(pickerDiv, actionContainer);
                }
            }

            // Interactive options & stepper listeners
            infoContainer.querySelectorAll('.bs-chip').forEach(chip => {
                chip.addEventListener('click', (e) => {
                    const group = e.target.closest('.bs-chips');
                    if (group) {
                        group.querySelectorAll('.bs-chip').forEach(c => c.classList.remove('active'));
                        e.target.classList.add('active');
                    }
                });
            });

            infoContainer.querySelectorAll('.bs-qty-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const input = e.target.parentNode.querySelector('.bs-qty-input');
                    if (!input) return;
                    let val = parseInt(input.value, 10) || 1;
                    if (e.target.dataset.action === 'plus') val++;
                    else if (e.target.dataset.action === 'minus' && val > 1) val--;
                    input.value = val;
                });
            });
        }

        // 3. Detailed Information Tabs (Mô tả, Thông số, Bảo hành, Đánh giá)
        if (!detailBox.querySelector('.bs-detail-tabs-section')) {
            const tabsSection = document.createElement('div');
            tabsSection.className = 'bs-detail-tabs-section';
            tabsSection.innerHTML = `
                <div class="bs-detail-tabs">
                    <button type="button" class="bs-tab-btn active" data-tab="desc">📝 Mô tả sản phẩm</button>
                    <button type="button" class="bs-tab-btn" data-tab="specs">📊 Thông số kỹ thuật</button>
                    <button type="button" class="bs-tab-btn" data-tab="warranty">🛡️ Bảo hành & Cam kết</button>
                    <button type="button" class="bs-tab-btn" data-tab="reviews">⭐ Đánh giá (128)</button>
                </div>
                <div class="bs-tab-content active" id="tab-desc">
                    <h3>Đặc điểm nổi bật của sản phẩm</h3>
                    <p>Sản phẩm chính hãng mang lại cảm giác thi đấu và trải nghiệm vận động đẳng cấp. Khung đúc mật độ cao công nghệ Nano tiên tiến giúp giảm chấn và gia tăng lực đẩy vượt trội.</p>
                    <ul>
                        <li>Chất liệu High Modulus Graphite cao cấp chịu nhiệt và chịu va đập cực tốt.</li>
                        <li>Thiết kế khí động học giảm tối đa sức cản không khí khi vung tay.</li>
                        <li>Đạt chuẩn thi đấu quốc tế BWF với độ chính xác cao.</li>
                    </ul>
                </div>
                <div class="bs-tab-content" id="tab-specs">
                    <h3>Thông số kỹ thuật sản phẩm</h3>
                    <table class="bs-specs-table">
                        <tr><td>Thương hiệu</td><td>Chính hãng (Yonex / Lining / Victor / VNB)</td></tr>
                        <tr><td>Chất liệu khung</td><td>High Modulus Graphite + Carbon Fiber</td></tr>
                        <tr><td>Độ cứng thân vợt</td><td>Trung bình / Cứng</td></tr>
                        <tr><td>Trọng lượng / Cán</td><td>4U / G5 (80-84g)</td></tr>
                        <tr><td>Mức căng tối đa</td><td>12.5 kg (28 lbs)</td></tr>
                        <tr><td>Xuất xứ</td><td>Nhật Bản / Đài Loan / Trung Quốc</td></tr>
                    </table>
                </div>
                <div class="bs-tab-content" id="tab-warranty">
                    <h3>Chính sách bảo hành & Giao hàng</h3>
                    <div class="bs-warranty-grid">
                        <div class="bs-warranty-card">
                            <span class="bs-warranty-icon">🛡️</span>
                            <strong>Bảo hành 60 ngày</strong>
                            <p>Đổi mới ngay lập tức nếu có lỗi hư hỏng do nhà sản xuất trong thời gian bảo hành.</p>
                        </div>
                        <div class="bs-warranty-card">
                            <span class="bs-warranty-icon">🚚</span>
                            <strong>Giao hàng toàn quốc</strong>
                            <p>Kiểm tra hàng trước khi thanh toán. Giao siêu tốc trong 2H tại nội thành.</p>
                        </div>
                        <div class="bs-warranty-card">
                            <span class="bs-warranty-icon">🛠️</span>
                            <strong>Hỗ trợ trọn đời</strong>
                            <p>Thay gen vợt, sơn logo mặt vợt và tư vấn đan cước miễn phí trọn đời tại cửa hàng.</p>
                        </div>
                    </div>
                </div>
                <div class="bs-tab-content" id="tab-reviews">
                    <h3>Đánh giá từ người dùng</h3>
                    <div class="bs-reviews-overview">
                        <div class="bs-reviews-score">
                            <strong>4.9</strong>
                            <div class="bs-stars">★★★★★</div>
                            <span>128 đánh giá thực tế</span>
                        </div>
                        <div class="bs-reviews-bars">
                            <div class="bs-bar-row"><span>5★</span><div class="bs-bar-track"><div class="bs-bar-fill" style="width:92%"></div></div><span>92%</span></div>
                            <div class="bs-bar-row"><span>4★</span><div class="bs-bar-track"><div class="bs-bar-fill" style="width:6%"></div></div><span>6%</span></div>
                            <div class="bs-bar-row"><span>3★</span><div class="bs-bar-track"><div class="bs-bar-fill" style="width:2%"></div></div><span>2%</span></div>
                        </div>
                    </div>
                    <div class="bs-review-item">
                        <div class="bs-review-user"><strong>Nguyễn Văn Hoàng</strong> <span class="bs-verified">✓ Đã mua hàng</span></div>
                        <div class="bs-stars" style="color:#ffb400">★★★★★</div>
                        <p>Vợt đánh rất đầm tay, vung nhanh và smash mượt. Shop đóng gói siêu chắc chắn có xốp chống sóc. 10/10 điểm!</p>
                        <span class="bs-review-date">Đánh giá 2 ngày trước</span>
                    </div>
                    <div class="bs-review-item">
                        <div class="bs-review-user"><strong>Trần Minh Tuấn</strong> <span class="bs-verified">✓ Đã mua hàng</span></div>
                        <div class="bs-stars" style="color:#ffb400">★★★★★</div>
                        <p>Giao hàng trong ngày nhanh kinh khủng. Vợt đẹp mê lỡ đan cước 11kg nảy lắm nha mọi người.</p>
                        <span class="bs-review-date">Đánh giá 5 ngày trước</span>
                    </div>
                </div>
            `;
            const outerWrapper = document.querySelector('.trung-bay-san-pham') || detailBox.parentElement || detailBox;
            outerWrapper.appendChild(tabsSection);

            tabsSection.querySelectorAll('.bs-tab-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    tabsSection.querySelectorAll('.bs-tab-btn').forEach(b => b.classList.remove('active'));
                    tabsSection.querySelectorAll('.bs-tab-content').forEach(c => c.classList.remove('active'));
                    const tabId = e.target.dataset.tab;
                    e.target.classList.add('active');
                    tabsSection.querySelector(`#tab-${tabId}`)?.classList.add('active');
                });
            });
        }
    }

    async function renderSharedLayout() {
        injectShellStyles();
        setTheme(document.documentElement.dataset.theme || 'light');
        const header = document.querySelector('.header');
        if (header) {
            header.innerHTML = `
                <div class="bs-header">
                    <a class="bs-brand" href="trangchu.html" aria-label="Badminton Store — Trang chủ">
                        <span class="bs-brand__mark" aria-hidden="true"><svg class="logo-svg" viewBox="0 0 64 64" focusable="false"><g transform="rotate(40 32 32)" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path stroke-width="3" d="M26.5 44 15 11.5M29.3 44 23.4 9.6M32 44V9M34.7 44l5.9-34.4M37.5 44 49 11.5"/><path stroke-width="2.4" d="M20.2 27.6c7.9-2.2 15.7-2.2 23.6 0"/><path stroke-width="2.2" d="M15 11.5c2.6-1.2 5.4-1.8 8.4-1.9M23.4 9.6c2.8-.5 5.7-.7 8.6-.6m0 0c2.9-.1 5.8.1 8.6.6m0 0c3 .1 5.8.7 8.4 1.9"/><path class="logo-cork" stroke-width="1.6" d="M24.5 44h15v1.6a7.5 7.5 0 0 1-15 0Z"/></g></svg></span>
                        <span class="bs-brand__text"><strong>BADMINTON</strong><small>STORE</small></span>
                    </a>
                    <form class="bs-search" role="search" action="sanpham.html">
                        <label class="bs-visually-hidden" for="shared-search">Tìm sản phẩm</label>
                        <input class="bs-search__input search-input" id="shared-search" name="q" type="search" placeholder="Tìm vợt, giày, phụ kiện…" autocomplete="off">
                        <button class="bs-search__button" type="submit" aria-label="Tìm kiếm">${icons.search}</button>
                    </form>
                    <div class="bs-header__actions">
                         <button class="bs-icon-button bs-ambient-action" type="button" data-ambient-toggle aria-label="Tắt hiệu ứng hạt tuyết" aria-pressed="true"><span aria-hidden="true">❄</span></button>
                        <button class="bs-icon-button bs-theme-action" type="button" data-theme-toggle aria-label="Đổi giao diện"><span data-theme-icon aria-hidden="true">☾</span></button>
                        <div class="bs-notification-widget" data-notification-widget>
                            <button class="bs-icon-button" type="button" data-notification-toggle aria-label="Thông báo" aria-expanded="false">${icons.bell}<span class="bs-notification-badge" data-notification-badge hidden></span></button>
                            <section class="bs-notification-popover" data-notification-popover aria-label="Thông báo mới" hidden>
                                <div class="bs-notification-popover__head"><strong>Thông báo</strong><span data-notification-summary>Đang tải…</span></div>
                                <div class="bs-notification-list" data-notification-list><p class="bs-notification-empty">Đang tải thông báo…</p></div>
                                <a class="bs-notification-more" href="canhan.html#notifications">Xem thêm thông báo →</a>
                            </section>
                        </div>
                        <a class="bs-icon-button" href="giohang.html" aria-label="Giỏ hàng">${icons.cart}<span class="bs-cart-count" data-cart-count hidden>0</span></a>
                        <details class="bs-user">
                            <summary class="bs-icon-button" aria-label="Tài khoản">${icons.user}</summary>
                            <div class="bs-user-menu" data-user-menu><div class="bs-user-menu__identity"><strong>Khách hàng</strong><span>Đăng nhập để quản lý tài khoản</span></div><a href="dangnhap.html">Đăng nhập</a><a href="dangky.html">Tạo tài khoản</a></div>
                        </details>
                    </div>
                </div>`;
            header.querySelector('.bs-search')?.addEventListener('submit', (event) => {
                event.preventDefault();
                searchProduct();
            });
        }

        const menu = document.getElementById('menu');
        if (menu) {
            const page = decodeURIComponent(window.location.pathname.split('/').pop() || '');
            const categories = [
                ['sanpham.html?danh_muc=1', '🏸 Vợt cầu lông', 'HOT'], ['sanpham.html?danh_muc=2', '👟 Giày cầu lông', 'NEW'],
                ['sanpham.html?danh_muc=3', '👕 Áo cầu lông', ''], ['sanpham.html?danh_muc=4', '👗 Váy cầu lông', ''],
                ['sanpham.html?danh_muc=5', '🩳 Quần cầu lông', ''], ['sanpham.html?danh_muc=6', '🎒 Túi vợt', 'HOT'],
                ['sanpham.html?danh_muc=7', '🎒 Balo', ''], ['sanpham.html?danh_muc=8', '🎾 Phụ kiện', '']
            ];
            const productActive = page === 'sanpham.html' || page.includes('chi tiết') || categories.some(([href]) => href === page);
            const categoryLinks = categories.map(([href, label, badge]) =>
                `<a href="${href}"${page === href ? ' aria-current="page"' : ''}><span>${label}</span>${badge ? `<span class="bs-cat-badge">${badge}</span>` : ''}</a>`
            ).join('');
            const pageLink = (href, label) => `<li><a href="${href}"${page === href ? ' aria-current="page"' : ''}>${label}</a></li>`;
            menu.innerHTML = `<nav class="bs-nav" aria-label="Điều hướng chính">
                <button class="bs-mobile-toggle" type="button" aria-expanded="false">Danh mục</button>
                <ul class="bs-nav__links">
                    ${pageLink('trangchu.html', 'Trang chủ')}
                    <li class="bs-nav__products"><details><summary${productActive ? ' aria-current="page"' : ''}>Sản phẩm</summary><div class="bs-nav__catalog"><div class="bs-nav__catalog-head"><strong>Mua sắm theo danh mục</strong><a href="sanpham.html">Xem tất cả →</a></div><div class="bs-nav__catalog-grid">${categoryLinks}</div></div></details></li>
                    ${pageLink('sanpham.html?sale=true', 'Sale off')}
                    ${pageLink('tin tức.html', 'Tin tức')}
                    ${pageLink('hướng dẫn.html', 'Hướng dẫn')}
                    ${pageLink('lienhe.html', 'Liên hệ')}
                </ul>
            </nav>`;
            const toggle = menu.querySelector('.bs-mobile-toggle');
            const closeMobileMenu = () => {
                menu.querySelector('.bs-nav')?.classList.remove('is-open');
                toggle?.setAttribute('aria-expanded', 'false');
            };
            document.addEventListener('keydown', event => {
                if (event.key === 'Escape' && toggle?.getAttribute('aria-expanded') === 'true') {
                    closeMobileMenu(); toggle.focus();
                }
            });
            document.addEventListener('pointerdown', event => {
                if (!menu.contains(event.target)) closeMobileMenu();
            });
            toggle?.addEventListener('click', () => {
                const nav = toggle.closest('.bs-nav');
                const open = nav.classList.toggle('is-open');
                toggle.setAttribute('aria-expanded', String(open));
            });
            menu.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
                menu.querySelector('.bs-nav')?.classList.remove('is-open');
                toggle?.setAttribute('aria-expanded', 'false');
            }));
        }

        const footer = document.getElementById('cuoitrang');
        if (footer) {
            footer.innerHTML = `<footer class="bs-footer"><div class="bs-footer__grid"><section><h2>BADMINTON STORE</h2><p>Trang bị đúng chất cho mọi trận cầu — sản phẩm rõ nguồn gốc, tư vấn vừa tay và hỗ trợ tận tâm.</p></section><section><h3>Mua sắm</h3><ul><li><a href="sanpham.html?danh_muc=1">Vợt cầu lông</a></li><li><a href="sanpham.html?danh_muc=2">Giày cầu lông</a></li><li><a href="sanpham.html?danh_muc=8">Phụ kiện</a></li></ul></section><section><h3>Hỗ trợ</h3><ul><li><a href="hướng dẫn.html">Hướng dẫn mua hàng</a></li><li><a href="lienhe.html">Liên hệ</a></li><li><a href="canhan.html">Tài khoản của tôi</a></li></ul></section><section><h3>Kết nối</h3><ul><li><a href="lienhe.html">Gửi yêu cầu hỗ trợ</a></li><li><a href="tin tức.html">Tin tức cầu lông</a></li><li><span class="bs-footer__dot"></span>Thông tin liên hệ được công bố tại trang Liên hệ</li></ul></section></div><div class="bs-footer__bottom">© ${new Date().getFullYear()} Badminton Store.<span>Mua sắm an tâm · Thanh toán bảo mật</span></div></footer>`;
        }

        setupSearchSuggestions();
        setupStickyShell();
        setupExperienceEffects();
        setupNotificationWidgets();

        // Tự động nâng cấp giao diện Chi tiết sản phẩm nếu có
        enhanceDetailPage();

        document.querySelectorAll('[data-theme-toggle]').forEach((button) => button.addEventListener('click', toggleTheme));
        const user = await me();
        const userMenu = document.querySelector('[data-user-menu]');
        if (userMenu && user) {
            userMenu.innerHTML = '';
            const identity = document.createElement('div');
            identity.className = 'bs-user-menu__identity';
            const name = document.createElement('strong');
            name.textContent = user.fullname || user.username;
            const email = document.createElement('span');
            email.textContent = user.email || `@${user.username}`;
            identity.append(name, email);
            const account = document.createElement('a');
            account.href = 'canhan.html';
            account.textContent = 'Không gian cá nhân';
            userMenu.append(identity, account);
            const wishlist = document.createElement('a');
            wishlist.href = 'yeuthich.html';
            wishlist.textContent = 'Sản phẩm yêu thích';
            userMenu.appendChild(wishlist);
            if (['admin', 'superadmin'].includes(user.role)) {
                const admin = document.createElement('a');
                admin.href = 'admin.html';
                admin.textContent = 'Trang quản trị';
                userMenu.appendChild(admin);
            }
            const signout = document.createElement('button');
            signout.type = 'button';
            signout.className = 'bs-user-menu__danger';
            signout.textContent = 'Đăng xuất';
            signout.addEventListener('click', () => logout());
            userMenu.appendChild(signout);
            capNhatBadgeGioHang();
        }
    }

    function setupNotificationWidgets() {
        const widgets = [...document.querySelectorAll('[data-notification-widget]')];
        if (!widgets.length) return;
        widgets.forEach((widget) => {
            if (widget.dataset.notificationBound) return;
            widget.dataset.notificationBound = 'true';
            const button = widget.querySelector('[data-notification-toggle]');
            const popover = widget.querySelector('[data-notification-popover]');
            const list = widget.querySelector('[data-notification-list]');
            const summary = widget.querySelector('[data-notification-summary]');
            if (!button || !popover || !list) return;
            button.addEventListener('click', () => {
                const opening = popover.hidden;
                popover.hidden = !opening;
                button.setAttribute('aria-expanded', String(opening));
                if (opening) loadNotificationPreview(widget);
            });
            document.addEventListener('pointerdown', (event) => {
                if (!widget.contains(event.target)) {
                    popover.hidden = true;
                    button.setAttribute('aria-expanded', 'false');
                }
            });
            document.addEventListener('keydown', (event) => {
                if (event.key === 'Escape') {
                    popover.hidden = true;
                    button.setAttribute('aria-expanded', 'false');
                }
            });
            if (!getToken()) {
                summary.textContent = 'Dành cho tài khoản của bạn';
                list.replaceChildren(makeNotificationEmpty('Đăng nhập để xem thông báo.'));
            }
        });
        if (getToken()) loadNotificationPreview(widgets[0]);
    }

    let notificationPreviewRequest = null;
    async function loadNotificationPreview(widget) {
        if (!getToken()) return;
        const target = widget || document.querySelector('[data-notification-widget]');
        if (!target) return;
        const list = target.querySelector('[data-notification-list]');
        const summary = target.querySelector('[data-notification-summary]');
        if (!list || !summary) return;
        try {
            notificationPreviewRequest ||= request('/api/thong-bao').finally(() => { notificationPreviewRequest = null; });
            const data = await notificationPreviewRequest;
            const unread = Math.max(0, Number(data.unread) || 0);
            document.querySelectorAll('[data-notification-badge]').forEach((badge) => {
                badge.textContent = unread > 99 ? '99+' : String(unread);
                badge.hidden = unread < 1;
                badge.closest('[data-notification-toggle]')?.setAttribute('aria-label', unread ? `Thông báo, ${unread} chưa đọc` : 'Thông báo');
            });
            const notices = Array.isArray(data.notifications) ? data.notifications : [];
            summary.textContent = unread ? `${unread} chưa đọc` : 'Cập nhật mới nhất';
            list.replaceChildren();
            if (!notices.length) list.appendChild(makeNotificationEmpty('Bạn chưa có thông báo nào.'));
            notices.slice(0, 5).forEach((notice) => {
                const item = document.createElement('a');
                item.className = `bs-notification-item${notice.DaDoc ? '' : ' is-unread'}`;
                item.href = 'canhan.html#notifications';
                const title = document.createElement('strong');
                title.textContent = notice.TieuDe || 'Thông báo từ Badminton Store';
                const body = document.createElement('p');
                body.textContent = notice.NoiDung || '';
                item.append(title, body);
                list.appendChild(item);
            });
        } catch (_) {
            summary.textContent = 'Chưa thể tải';
            list.replaceChildren(makeNotificationEmpty('Không thể tải thông báo lúc này. Thử lại sau nhé.'));
        }
    }

    function makeNotificationEmpty(message) {
        const empty = document.createElement('p');
        empty.className = 'bs-notification-empty';
        empty.textContent = message;
        return empty;
    }

    // API tương thích cho các trang cũ.
    window.showToast = showToast;
    window.searchProduct = searchProduct;
    window.themVaoGioHang = themVaoGioHang;
    window.muaNgay = muaNgay;
    window.capNhatBadgeGioHang = capNhatBadgeGioHang;
    window.renderSharedLayout = renderSharedLayout;
    window.toggleTheme = toggleTheme;
    window.dangXuat = () => logout();
    window.layThongTinUser = () => me(true).then((user) => user ? ({ isLoggedIn: true, ...user }) : ({ isLoggedIn: false }));
    window.xoaCache = () => { currentUser = null; currentUserRequest = null; };
    window.capNhatPopupDangNhap = () => renderSharedLayout();
    // Những tên toàn cục lexical được các script cũ tham chiếu trực tiếp.
    window.getApiHeaders = getApiHeaders;
    window.getAuthToken = getToken;
    window.AuthStore = { getToken, getApiHeaders, clear: clearSession };

    const preferredTheme = localStorage.getItem(THEME_KEY)
        || localStorage.getItem('theme')
        || 'dark';
    setTheme(preferredTheme);

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            renderSharedLayout();
            enhanceDetailPage();
        }, { once: true });
    } else {
        renderSharedLayout();
        enhanceDetailPage();
    }

    window.addEventListener('load', () => {
        renderSharedLayout();
        enhanceDetailPage();
    });

    setTimeout(() => {
        renderSharedLayout();
        enhanceDetailPage();
    }, 150);
})();

// Aliases lexical cho mã inline cũ. Giá trị danh tính không bao giờ lấy từ username localStorage.
const API_BASE = window.API_BASE;
const API_HEADERS = window.API_HEADERS;

// Widget hội thoại dùng chung trên các trang cửa hàng; không chèn vào Admin.
(function loadStoreChatWidgets() {
    function install() {
        if (!document.body || document.body.classList.contains('admin-body')) return;
        if (!document.querySelector('link[data-store-chat-styles]')) {
            const styles = document.createElement('link');
            styles.rel = 'stylesheet';
            styles.href = new URL('css/store-chat.css?v=20261127-chat-expand-2', document.baseURI).href;
            styles.dataset.storeChatStyles = 'true';
            document.head.appendChild(styles);
        }
        if (document.querySelector('script[data-store-chat-widget]')) return;
        // async=false giữ đúng thứ tự: chat-notify.js phải chạy trước store-chat.js.
        [['css/chat-notify.js?v=20261127-notify-1', 'chatNotify'], ['css/store-chat.js?v=20261127-chat-expand-2', 'storeChatWidget']].forEach(([src, key]) => {
            const script = document.createElement('script');
            script.src = new URL(src, document.baseURI).href;
            script.dataset[key] = 'true';
            script.async = false;
            document.body.appendChild(script);
        });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install, { once: true });
    else install();
})();
