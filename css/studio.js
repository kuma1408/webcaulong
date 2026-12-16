(() => {
    'use strict';
    const paths = {
        pin: 'M14 2l8 8-4 1-5 6-6-6 6-5zM10 14l-7 7',
        columns: 'M3 4h18v16H3zM10 4v16M15 4v16',
        lines: 'M3 6h18M3 12h18M3 18h18',
        save: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
        reload: 'M20 10a8 8 0 1 0-1 7M20 4v6h-6',
        sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
        moon: 'M21 14A9.5 9.5 0 0 1 10 3a9.5 9.5 0 1 0 11 11z',
        search: 'M17 10A7 7 0 1 1 3 10a7 7 0 1 1 14 0M15 15l6 6',
        add: 'M12 4v16M4 12h16',
        mic: 'M15 5a3 3 0 0 0-6 0v7a3 3 0 0 0 6 0zM5 11a7 7 0 0 0 14 0M12 18v4m-4 0h8',
        smile: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M8 10h.1M16 10h.1M8 15q4 4 8 0',
        clip: 'M9 13l7-7a2 2 0 0 1 3 3L9 19a4 4 0 0 1-6-6L13 3a6 6 0 0 1 9 8L12 21',
        clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
        exit: 'M10 3H4v18h6M9 12h12m-5-5 5 5-5 5',
        link: 'M5 19 19 5M8 5h11v11',
        chart: 'M4 19V9m6 10V4m6 15v-7m5 7H2',
        image: 'M3 4h18v16H3zM3 16l6-6 5 5 3-3 4 4M16 8h.1',
        note: 'M4 3h16v18H4zM8 8h8M8 12h8M8 16h4',
        tag: 'M2 3h10l10 10-9 9L2 11zM7 7h.1',
        bolt: 'M14 2 4 14h7l-1 8 10-13h-7z',
        mail: 'M3 5h18v14H3zM3 6l9 7 9-7'
    };
    const alias = {'＋':'add','⇩':'save','↻':'reload','◐':'moon','⏱':'clock','↗':'link','⎋':'exit','%':'tag','◇':'columns'};
    // Geometry is selected from this local set only.
    function icon(name) {
        const d = paths[alias[name] || name] || paths.note;
        return '<svg aria-hidden="true" class="court-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '"/></svg>';
    }
    window.studioIcon = icon;
    function restore(key) {
        try {
            const data = JSON.parse(localStorage.getItem(key));
            return new Set(Array.isArray(data) ? data : []);
        } catch { return new Set(); }
    }
    function persist(key, items) {
        try { localStorage.setItem(key, JSON.stringify([...items])); } catch {}
    }
    function prefix(node, name) {
        if (node && !node.querySelector('svg')) node.insertAdjacentHTML('afterbegin', icon(name));
    }
    window.installStudioColumns = (table, tools, view) => {
        const headers = [...table.tHead.rows[0].cells];
        const columns = headers.map(th => th.textContent.trim());
        const key = 'studio.columns.' + view + '.' + table.tBodies[0].id;
        const hidden = restore(key);
        const toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.innerHTML = icon('columns') + 'Cột';
        tools.querySelector('[data-ap-density]').before(toggle);
        prefix(tools.querySelector('[data-ap-density]'), 'lines');
        prefix(tools.querySelector('[data-ap-export]'), 'save');
        const modal = document.createElement('dialog');
        modal.className = 'court-dialog studio-columns';
        modal.setAttribute('aria-label', 'Chọn cột hiển thị');
        modal.innerHTML = '<div class="court-heading"><h2>Cột hiển thị</h2><button type="button" aria-label="Đóng">×</button></div><p>Áp dụng cho bảng này và tệp CSV xuất từ bảng.</p><div class="studio-choices"></div><button type="button">Hiện tất cả</button>';
        document.body.append(modal);
        toggle.onclick = () => modal.showModal();
        modal.querySelector('button').onclick = () => modal.close();
        table.applyStudioColumns = () => {
            for (const row of table.rows) {
                if (row.cells.length !== columns.length) continue;
                columns.forEach((title, i) => row.cells[i].classList.toggle('studio-off', hidden.has(title)));
            }
            toggle.setAttribute('aria-pressed', String(hidden.size > 0));
        };
        function update() {
            persist(key, hidden);
            table.applyStudioColumns();
            table.apApplyFilter?.();
        }
        columns.forEach((title, i) => {
            if (!i || !title || /thao tác|hành động|chuyển trạng thái/i.test(title)) return;
            const label = document.createElement('label');
            const check = document.createElement('input');
            check.type = 'checkbox';
            check.checked = !hidden.has(title);
            check.onchange = () => {
                if (check.checked) hidden.delete(title);
                else hidden.add(title);
                update();
            };
            label.append(check, title);
            modal.querySelector('.studio-choices').append(label);
        });
        modal.lastElementChild.onclick = () => {
            hidden.clear();
            modal.querySelectorAll('input').forEach(input => input.checked = true);
            update();
        };
        table.applyStudioColumns();
    };

    const nav = document.querySelector('#adminNavigation');
    const pin = document.querySelector('#pinView');
    const pins = document.querySelector('#studioPins');
    const key = 'studio.pinned';
    const saved = restore(key);
    function renderPins() {
        const current = nav.querySelector('[data-admin-view].is-active')?.dataset.adminView;
        const title = saved.has(current) ? 'Bỏ ghim mục này' : 'Ghim mục vào đầu menu';
        pin.title = title;
        pin.setAttribute('aria-label', title);
        pin.setAttribute('aria-pressed', String(saved.has(current)));
        pins.replaceChildren();
        for (const button of nav.querySelectorAll('[data-admin-view]:not([hidden])')) {
            if (!saved.has(button.dataset.adminView)) continue;
            const link = document.createElement('button');
            link.type = 'button';
            link.title = [...button.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim();
            link.setAttribute('aria-label', 'Đã ghim · ' + link.title);
            link.append(button.querySelector('svg').cloneNode(true));
            link.onclick = () => button.click();
            pins.append(link);
        }
        pins.hidden = !pins.childElementCount;
    }
    prefix(pin, 'pin');
    pin.onclick = () => {
        const view = nav.querySelector('[data-admin-view].is-active')?.dataset.adminView;
        if (!view) return;
        if (saved.has(view)) saved.delete(view);
        else saved.add(view);
        persist(key, saved);
        renderPins();
    };
    const watcher = new MutationObserver(renderPins);
    nav.querySelectorAll('[data-admin-view]').forEach(item => watcher.observe(item, {attributeFilter:['class','hidden']}));
    renderPins();
    for (const [id,name] of Object.entries({adminRefresh:'reload',btnAdminClearCache:'reload',adminLogout:'exit',
        adminChatEmoji:'smile',adminChatRecord:'mic',adminChatChooseFile:'clip',chatRefresh:'reload',adminAiRefresh:'reload'})) {
        const target = document.getElementById(id);
        if (id.startsWith('adminChat')) target.textContent = '';
        prefix(target, name);
    }
    prefix(document.querySelector('.health-actions [data-jump-view]'), 'chart');
    const formIcons = ['tag','chart','bolt','image','note','note','mail'];
    document.querySelectorAll('.admin-form-section__icon').forEach((el,i) => el.innerHTML = icon(formIcons[i]));
    document.querySelectorAll('.admin-approval-intro').forEach(el => {
        const view = el.closest('[data-admin-panel]')?.dataset.adminPanel;
        const source = nav.querySelector('[data-admin-view="' + view + '"] svg');
        if (source) el.prepend(source.cloneNode(true));
    });
})();
