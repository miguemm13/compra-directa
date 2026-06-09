import { getLocalOrders, getLocalProducts, getLocalUsers, saveLocalOrders, saveLocalProducts } from './storage.js';

export function switchAdminTab(tabId) {
    document.querySelectorAll('.admin-tab').forEach(t => t.classList.add('hidden'));
    document.getElementById(`admin-tab-${tabId}`).classList.remove('hidden');
    
    // Update tab styles
    document.querySelectorAll('[id^="tab-btn-"]').forEach(btn => {
        btn.classList.remove('border-primary', 'text-primary');
        btn.classList.add('text-slate-400');
    });
    
    const activeBtn = document.getElementById(`tab-btn-${tabId}`);
    if(activeBtn) {
        activeBtn.classList.add('border-primary', 'text-primary');
        activeBtn.classList.remove('text-slate-400');
    }
    
    if (tabId === 'crud') renderAdminTable();
    if (tabId === 'sales') renderAdminSales();
    if (tabId === 'dashboard') {
        const orders = getLocalOrders();
        const products = getLocalProducts();

        document.getElementById('metric-earnings').textContent = `$${orders.reduce((acc, o) => acc + o.total, 0).toFixed(2)}`;
        document.getElementById('metric-users-reg').textContent = getLocalUsers().length;
        document.getElementById('metric-users-act').textContent = localStorage.getItem('cd_active_counter') || '0';

        const topThree = [...products].sort((a,b) => b.salesCount - a.salesCount).slice(0,3);
        document.getElementById('top-products-list').innerHTML = topThree.map((p, idx) => `
            <div class="flex justify-between items-center py-3 border-b border-slate-100 dark:border-darkBorder last:border-0 text-xs">
                <span class="font-medium text-slate-800 dark:text-slate-200">${idx+1}. ${p.title}</span>
                <span class="text-primary font-semibold tracking-wider">${p.salesCount} ventas</span>
            </div>
        `).join('');
    }
}

export function renderAdminTable() {
    const tbody = document.getElementById('admin-table-body');
    if (!tbody) return;
    tbody.innerHTML = getLocalProducts().map(p => `
        <tr class="hover:bg-slate-50 dark:hover:bg-darkHover transition-colors border-b border-slate-100 dark:border-darkBorder">
            <td class="p-3"><img src="${p.image}" class="w-8 h-8 object-contain"></td>
            <td class="p-3 truncate max-w-[140px] text-slate-800 dark:text-slate-200 font-medium">${p.title}</td>
            <td class="p-3 font-semibold text-primary">$${p.price.toFixed(2)}</td>
            <td class="p-3 text-right space-x-3">
                <button onclick="window.cd.loadEditCrud(${p.id})" class="text-slate-400 hover:text-primary transition-colors cursor-pointer text-xs font-semibold uppercase tracking-wider">Editar</button>
                <button onclick="window.cd.deleteCrud(${p.id})" class="text-slate-400 hover:text-red-500 transition-colors cursor-pointer text-xs font-semibold uppercase tracking-wider">Borrar</button>
            </td>
        </tr>
    `).join('');
}

export function renderAdminSales() {
    const tbody = document.getElementById('admin-sales-body');
    if (!tbody) return;
    const orders = getLocalOrders();

    if (orders.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="text-center text-slate-400 text-sm py-8 italic">No hay ventas registradas.</td></tr>`;
        return;
    }

    tbody.innerHTML = orders.map((o, idx) => `
        <tr class="hover:bg-slate-50 dark:hover:bg-darkHover transition-colors border-b border-slate-100 dark:border-darkBorder">
            <td class="p-3 font-mono text-xs text-slate-500">${o.id}</td>
            <td class="p-3 text-sm text-slate-800 dark:text-slate-200 font-medium">${o.client}</td>
            <td class="p-3 font-semibold text-primary text-sm">$${o.total.toFixed(2)}</td>
            <td class="p-3 text-slate-400 text-xs">${o.date}</td>
            <td class="p-3 text-right">
                <select onchange="window.cd.updateOrderStatus(${idx}, this.value)" class="bg-transparent border border-slate-200 dark:border-darkBorder rounded-none p-1.5 text-xs text-slate-800 dark:text-slate-200 outline-none focus:border-primary">
                    <option value="Pendiente" ${o.status === 'Pendiente' ? 'selected' : ''}>Pendiente</option>
                    <option value="Enviado" ${o.status === 'Enviado' ? 'selected' : ''}>Enviado</option>
                    <option value="Entregado" ${o.status === 'Entregado' ? 'selected' : ''}>Entregado</option>
                </select>
            </td>
        </tr>
    `).join('');
}

export function updateOrderStatus(index, newStatus) {
    let orders = getLocalOrders();
    orders[index].status = newStatus;
    saveLocalOrders(orders);
}

export function loadEditCrud(id) {
    const p = getLocalProducts().find(prod => prod.id === id);
    if (!p) return;
    document.getElementById('crud-id').value = p.id;
    document.getElementById('crud-title').value = p.title;
    document.getElementById('crud-price').value = p.price;
    document.getElementById('crud-category').value = p.category;
    document.getElementById('crud-image').value = p.image;
    document.getElementById('crud-form-title').textContent = "Editar Producto";
    document.getElementById('crud-cancel-btn').classList.remove('hidden');
}

export function deleteCrud(id) {
    if (confirm('¿Seguro que deseas eliminar este producto?')) {
        const filtered = getLocalProducts().filter(p => p.id !== id);
        saveLocalProducts(filtered);
        renderAdminTable();
    }
}

export function resetCrudForm() {
    document.getElementById('admin-product-form').reset();
    document.getElementById('crud-id').value = '';
    document.getElementById('crud-form-title').textContent = "Añadir Producto";
    document.getElementById('crud-cancel-btn').classList.add('hidden');
}

export function initAdminEvents() {
    document.getElementById('admin-product-form').addEventListener('submit', function(e) {
        e.preventDefault();
        const id = document.getElementById('crud-id').value;
        const title = document.getElementById('crud-title').value;
        const price = parseFloat(document.getElementById('crud-price').value);
        const category = document.getElementById('crud-category').value;
        const image = document.getElementById('crud-image').value;

        let products = getLocalProducts();

        if (id) {
            const index = products.findIndex(p => p.id === parseInt(id));
            if (index !== -1) products[index] = { ...products[index], title, price, category, image };
        } else {
            products.push({ id: Date.now(), title, price, category, image, salesCount: 0, reviews: [] });
        }

        saveLocalProducts(products);
        resetCrudForm();
        renderAdminTable();
    });
}
