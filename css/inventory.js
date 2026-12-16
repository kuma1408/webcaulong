// The existing admin API limits lowstock to fewer than ten units.
window.bindInventory = function ({ request, edit }) {
    const dialog = document.querySelector('#stockPlan');
    const get = selector => dialog.querySelector(selector);
    const category = get('#stockCategory');
    const maximum = get('#stockMax');
    const goal = get('#stockGoal');
    const status = get('#stockSummary');
    const list = get('#stockList');
    const download = get('#stockExport');
    const reload = get('#stockReload');
    let rows = null;
    let plan = [];
    let generation = 0;

    function render() {
        if (!rows) return;
        list.replaceChildren();
        download.disabled = true;
        if (![maximum, goal].every(input => input.value && input.validity.valid)) {
            status.textContent = 'Nhập số nguyên từ 0 đến 9 cho tồn tối đa và từ 1 đến 1.000.000 cho mức mong muốn.';
            return;
        }
        plan = rows.filter(p => (!category.value || String(p.MaDM) === category.value)
            && p.TonKho <= maximum.valueAsNumber && p.TonKho < goal.valueAsNumber)
            .map(p => ({ ...p, needed: goal.valueAsNumber - Number(p.TonKho) }));
        const total = plan.reduce((sum, p) => sum + p.needed, 0);
        status.textContent = plan.length ? plan.length + ' mẫu · Cần nhập ' + total.toLocaleString('vi-VN') + ' đơn vị'
            : 'Không có sản phẩm cần nhập theo bộ lọc này.';
        download.disabled = !plan.length;
        for (const p of plan) {
            const line = document.createElement('button');
            line.type = 'button';
            const name = document.createElement('span');
            name.textContent = '#' + p.MaSP + ' · ' + p.TenSP;
            const stock = document.createElement('small');
            stock.textContent = p.TenDM + ' · Còn ' + p.TonKho + ' · Mở chỉnh sửa ↗';
            name.append(stock);
            const amount = document.createElement('b');
            amount.textContent = '+' + p.needed;
            line.append(name, amount);
            line.onclick = () => { dialog.close(); edit(p); };
            list.append(line);
        }
    }

    async function load() {
        const current = ++generation;
        rows = null;
        list.replaceChildren();
        download.disabled = reload.disabled = true;
        status.textContent = 'Đang kiểm tra tồn kho…';
        const products = new Map();
        try {
            for (let page = 1; ; page++) {
                const data = await request('/api/admin/products?status=active&quick_filter=lowstock&limit=100&page=' + page);
                if (current !== generation || !dialog.open) return;
                const before = products.size;
                for (const p of data.products) products.set(p.MaSP, p);
                if (products.size >= Number(data.total)) break;
                if (before === products.size) throw new Error('Incomplete inventory');
            }
            rows = [...products.values()].sort((a,b) => a.TonKho - b.TonKho || a.MaSP - b.MaSP);
            const previous = category.value;
            category.replaceChildren(new Option('Tất cả', ''));
            for (const [id, name] of new Map(rows.map(p => [p.MaDM, p.TenDM]))) {
                category.add(new Option(name, id, false, String(id) === previous));
            }
            render();
        } catch {
            if (current === generation) status.textContent = 'Không tải đủ dữ liệu kho. Hãy thử tải lại.';
        } finally {
            if (current === generation) reload.disabled = false;
        }
    }

    download.onclick = () => {
        const csv = [['Mã SP','Tên sản phẩm','Danh mục','Tồn kho','Mức mong muốn','Cần nhập'],
            ...plan.map(p => [p.MaSP, p.TenSP, p.TenDM, p.TonKho, goal.value, p.needed])];
        const quote = value => {
            const s = String(value).replaceAll('"', '""');
            return '"' + (/^\s*[=+@-]/.test(s) ? "'" : '') + s + '"';
        };
        const link = document.createElement('a');
        const contents = csv.map(row => row.map(quote).join(',')).join('\r\n');
        link.href = URL.createObjectURL(new Blob(['\uFEFF', contents], {type:'text/csv;charset=utf-8'}));
        link.download = 'nhap-hang.csv';
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    };
    get('[data-close]').onclick = () => dialog.close();
    reload.onclick = load;
    for (const input of [category, maximum, goal]) input.oninput = render;
    document.querySelectorAll('[data-stock-open]').forEach(button => {
        button.onclick = () => { dialog.showModal(); load(); };
    });
};
