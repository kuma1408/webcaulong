// Keep only the fields shown in the comparison, scoped to this browser tab.
const ProductCompare = (() => {
    const open = document.getElementById('compareOpen');
    const key = 'badminton.compare.v1';
    const fields = {
        GiaBan: 'Giá bán', ThuongHieu: 'Thương hiệu', TrongLuongCan: 'Trọng lượng',
        LoiChoi: 'Lối chơi', DiemCanBang: 'Điểm cân bằng',
        DoCungDua: 'Độ cứng đũa', LucCangToiDa: 'Lực căng tối đa',
        TonKho: 'Tình trạng', DanhGiaTrungBinh: 'Đánh giá'
    };
    const labels = {
        TAN_CONG: 'Tấn công', PHONG_THU: 'Phòng thủ', CAN_BANG: 'Cân bằng',
        NANG_DAU: 'Nặng đầu', NHE_DAU: 'Nhẹ đầu', CUNG: 'Cứng', TRUNG_BINH: 'Trung bình', MEM: 'Dẻo'
    };
    const selected = new Map();
    try {
        for (const item of JSON.parse(sessionStorage.getItem(key) || '[]').slice(0,3)) {
            if (Number.isSafeInteger(item.MaSP) && item.MaSP > 0) selected.set(item.MaSP, item);
        }
    } catch { /* Private mode can disable storage. */ }
    const dialog = document.createElement('dialog');
    dialog.className = 'court-dialog';
    dialog.setAttribute('aria-labelledby', 'compareTitle');
    dialog.innerHTML = '<div class="court-heading"><h2 id="compareTitle">So sánh sản phẩm</h2><button type="button" aria-label="Đóng">×</button></div><p role="status"></p><div class="compare-scroll"></div>';
    document.body.append(dialog);
    dialog.querySelector('button').onclick = () => dialog.close();
    const panel = dialog.querySelector('.compare-scroll');

    function sync() {
        open.textContent = 'So sánh (' + selected.size + '/3)';
        try { sessionStorage.setItem(key, JSON.stringify([...selected.values()])); } catch {}
        document.querySelectorAll('[data-compare-id]').forEach(updateButton);
    }
    function updateButton(button) {
        const active = selected.has(Number(button.dataset.compareId));
        button.textContent = active ? '✓ Đã chọn' : '＋ So sánh';
        button.setAttribute('aria-pressed', String(active));
    }
    function show(full = false) {
        dialog.querySelector('p').textContent = full ? 'Đã chọn đủ 3 sản phẩm. Bỏ một mẫu để chọn mẫu khác.'
            : selected.size < 2 ? 'Chọn từ 2 đến 3 sản phẩm để đối chiếu giá và thông số.'
            : 'Giá tại thời điểm chọn. Nhấn tên sản phẩm để xem chi tiết mới nhất.';
        panel.replaceChildren();
        if (selected.size) {
            const table = document.createElement('table');
            const items = [...selected.values()];
            const prices = items.map(p => Number(p.GiaBan)).filter(Number.isFinite);
            const best = Math.min(...prices);
            for (const [field, label] of Object.entries({ TenSP: 'Sản phẩm', ...fields, remove: 'Lựa chọn' })) {
                if (field !== 'remove' && items.every(p => p[field] == null || p[field] === '')) continue;
                const row = table.insertRow();
                const heading = document.createElement('th');
                heading.scope = 'row';
                heading.textContent = label;
                row.append(heading);
                for (const p of selected.values()) {
                    const cell = row.insertCell();
                    if (field === 'TenSP') {
                        const link = document.createElement('a');
                        link.href = 'chitiet.html?id=' + p.MaSP;
                        link.textContent = p.TenSP;
                        const src = window.BadmintonAuth.safeUrl(p.HinhAnh);
                        if (src) {
                            const image = new Image(64,64);
                            image.alt = '';
                            image.src = src;
                            link.prepend(image);
                        }
                        cell.append(link);
                    } else if (field === 'remove') {
                        const remove = document.createElement('button');
                        remove.type = 'button';
                        remove.textContent = 'Bỏ chọn';
                        remove.setAttribute('aria-label', 'Bỏ chọn ' + p.TenSP);
                        remove.onclick = () => { selected.delete(p.MaSP); sync(); show(); dialog.querySelector('button').focus(); };
                        cell.append(remove);
                    } else if (field === 'GiaBan' && p[field] != null) {
                        cell.textContent = Number(p[field]).toLocaleString('vi-VN') + ' ₫';
                        if (Number(p.GiaBan) === best && best < Math.max(...prices)) {
                            const badge = document.createElement('small');
                            badge.textContent = 'Giá thấp nhất';
                            cell.append(badge);
                        }
                    } else if (field === 'TonKho' && p[field] != null) {
                        cell.textContent = Number(p[field]) > 0 ? 'Còn hàng' : 'Hết hàng';
                    } else if (field === 'LucCangToiDa' && p[field]) {
                        cell.textContent = p[field] + ' lbs';
                    } else if (field === 'DanhGiaTrungBinh') {
                        cell.textContent = Number(p[field]) > 0 ? Number(p[field]).toFixed(1) + ' / 5' : 'Chưa có đánh giá';
                    } else cell.textContent = Object.hasOwn(labels, p[field]) ? labels[p[field]] : String(p[field] || '—').replaceAll('_', ' ');
                }
            }
            panel.append(table);
        }
        if (!dialog.open) dialog.showModal();
    }
    open.onclick = () => show();
    sync();
    return { attach(card, p) {
        const id = Number(p.MaSP);
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.compareId = id;
        button.className = 'compare-pick';
        updateButton(button);
        button.onclick = () => {
            if (selected.has(id)) selected.delete(id);
            else if (selected.size === 3) return show(true);
            else {
                const item = { MaSP: id, TenSP: p.TenSP, HinhAnh: p.HinhAnh };
                for (const field of Object.keys(fields)) item[field] = p[field];
                selected.set(id, item);
            }
            sync();
        };
        card.append(button);
    }};
})();
