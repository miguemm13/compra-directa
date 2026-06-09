let activeProductId = null;
let cart = JSON.parse(localStorage.getItem('cd_cart')) || [];

// =========================================================================
// CONTROL GLOBAL DE ENRUTADO SPA CON AISLAMIENTO DE ROLES
// =========================================================================
function navigateTo(viewId, productId = null) {
    const session = getActiveSession();

    if (viewId === 'admin' && (!session || session.role !== 'admin')) {
        alert('Acceso denegado: Este módulo está restringido exclusivamente a Administradores.');
        return navigateTo('landing');
    }

    document.querySelectorAll('.spa-view').forEach(v => v.classList.add('hidden'));
    document.getElementById(`view-${viewId}`).classList.remove('hidden');

    if (viewId === 'shop') renderShopProducts();
    if (viewId === 'landing') renderLandingProducts();
    if (viewId === 'admin') switchAdminTab('dashboard');
    if (viewId === 'product-detail' && productId) {
        activeProductId = productId;
        renderProductDetail(productId);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// =========================================================================
// GESTIÓN DEL MÓDULO DE FEEDBACK (RESEÑAS POR PRODUCTO)
// =========================================================================
function renderProductDetail(id) {
    const p = getLocalProducts().find(prod => prod.id === id);
    if (!p) return;

    document.getElementById('detail-img').src = p.image;
    document.getElementById('detail-category').textContent = p.category;
    document.getElementById('detail-title').textContent = p.title;
    document.getElementById('detail-price').textContent = `$${p.price.toFixed(2)}`;
    document.getElementById('detail-add-btn').onclick = () => addToCart(p.id);

    // Calcular promedio de estrellas
    const totalStars = p.reviews.reduce((acc, r) => acc + parseInt(r.stars), 0);
    const avg = p.reviews.length ? (totalStars / p.reviews.length).toFixed(1) : "0.0";
    document.getElementById('detail-stars-avg').textContent = `⭐ ${avg} (${p.reviews.length} valoraciones)`;

    // Renderizar lista de comentarios
    const list = document.getElementById('reviews-list');
    if (p.reviews.length === 0) {
        list.innerHTML = `<p class="text-slate-400 text-[11px] italic">Aún no hay opiniones de este artículo.</p>`;
    } else {
        list.innerHTML = p.reviews.map(r => `
            <div class="bg-slate-50 dark:bg-slate-950 p-2 rounded border border-slate-200 dark:border-slate-800 text-[11px]">
                <div class="flex justify-between font-bold mb-0.5">
                    <span class="text-slate-500 dark:text-slate-300">${r.user}</span>
                    <span class="text-amber-500">${"★".repeat(r.stars)}</span>
                </div>
                <p class="text-slate-600 dark:text-slate-400 italic">"${r.comment}"</p>
            </div>
        `).join('');
    }
}

document.getElementById('review-form').addEventListener('submit', function(e) {
    e.preventDefault();
    const session = getActiveSession();
    const stars = parseInt(document.getElementById('review-stars').value);
    const comment = document.getElementById('review-comment').value;

    let products = getLocalProducts();
    const index = products.findIndex(p => p.id === activeProductId);

    if (index !== -1) {
        const newUser = session ? session.name : "Invitado";
        products[index].reviews.push({ stars, user: newUser, comment });
        saveLocalProducts(products);
        document.getElementById('review-comment').value = '';
        renderProductDetail(activeProductId);
    }
});

// =========================================================================
// RENDERIZADO DE CATÁLOGO Y DESTACADOS
// =========================================================================
function renderLandingProducts() {
    const products = getLocalProducts();
    const featured = [...products].sort((a,b) => b.salesCount - a.salesCount).slice(0,4);
    const grid = document.getElementById('featured-products-grid');
    if (!grid) return;

    grid.innerHTML = featured.map(p => `
        <div class="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200 dark:border-slate-800 flex flex-col justify-between shadow-xs">
            <div class="bg-white rounded-lg p-2 flex items-center justify-center h-32 mb-2 border border-slate-100">
                <img src="${p.image}" onclick="navigateTo('product-detail', ${p.id})" class="max-h-full max-w-full object-contain cursor-pointer">
            </div>
            <h4 class="font-bold text-xs truncate">${p.title}</h4>
            <p class="text-xs font-black text-amber-500 mt-1">$${p.price.toFixed(2)}</p>
            <button onclick="addToCart(${p.id})" class="w-full bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-[11px] py-1.5 rounded-lg mt-2 cursor-pointer transition">Añadir</button>
        </div>
    `).join('');
}

function renderShopProducts() {
    const products = getLocalProducts();
    const select = document.getElementById('category-filter');
    if (select && select.innerHTML === '') {
        const categories = ['all', ...new Set(products.map(p => p.category))];
        select.innerHTML = categories.map(c => `<option value="${c}">${c === 'all' ? 'Todas' : c}</option>`).join('');
    }
    filterProducts();
}

function filterProducts() {
    const query = document.getElementById('search-input').value.toLowerCase();
    const category = document.getElementById('category-filter').value;
    const maxPrice = parseFloat(document.getElementById('price-filter').value) || Infinity;
    const products = getLocalProducts();

    const filtered = products.filter(p => {
        return p.title.toLowerCase().includes(query) && 
               (category === 'all' || p.category === category) && 
               (p.price <= maxPrice);
    });

    const grid = document.getElementById('shop-products-grid');
    if (!grid) return;

    grid.innerHTML = filtered.map(p => `
        <div class="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200 dark:border-slate-800 flex flex-col justify-between shadow-sm hover:border-slate-300 dark:hover:border-slate-700 transition">
            <div class="bg-white rounded-lg p-3 flex items-center justify-center h-36 mb-2 border border-slate-100">
                <img src="${p.image}" onclick="navigateTo('product-detail', ${p.id})" class="max-h-full max-w-full object-contain cursor-pointer">
            </div>
            <div>
                <h4 class="font-bold text-xs truncate cursor-pointer" onclick="navigateTo('product-detail', ${p.id})">${p.title}</h4>
                <p class="text-[9px] text-amber-500 font-bold uppercase tracking-wider mt-0.5">${p.category}</p>
                <p class="text-sm font-black mt-1">$${p.price.toFixed(2)}</p>
            </div>
            <div class="grid grid-cols-2 gap-2 mt-3">
                <button onclick="addToCart(${p.id})" class="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-[11px] py-1.5 rounded-lg cursor-pointer transition">Agregar</button>
                <button onclick="navigateTo('product-detail', ${p.id})" class="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 font-bold text-[11px] py-1.5 rounded-lg cursor-pointer transition">Detalles</button>
            </div>
        </div>
    `).join('');
}

// =========================================================================
// MÓDULO CONTROL DEL CARRITO DE COMPRAS COMPLETO
// =========================================================================
function addToCart(id) {
    const product = getLocalProducts().find(p => p.id === id);
    if (!product) return;

    const item = cart.find(i => i.id === id);
    if (item) item.quantity++;
    else cart.push({ ...product, quantity: 1 });
    updateCartUI();
}

function subtractCartItem(id) {
    const item = cart.find(i => i.id === id);
    if (!item) return;
    item.quantity--;
    if (item.quantity <= 0) removeCartItem(id);
    else updateCartUI();
}

function cloneCartItem(id) {
    const item = cart.find(i => i.id === id);
    if (item) item.quantity *= 2;
    updateCartUI();
}

function removeCartItem(id) {
    cart = cart.filter(i => i.id !== id);
    updateCartUI();
}

function clearCart() { cart = []; updateCartUI(); }

function updateCartUI() {
    localStorage.setItem('cd_cart', JSON.stringify(cart));
    const total = cart.reduce((acc, i) => acc + (i.price * i.quantity), 0);
    
    document.getElementById('cart-count').textContent = cart.reduce((acc, i) => acc + i.quantity, 0);
    document.getElementById('cart-subtotal').textContent = `$${total.toFixed(2)}`;
    document.getElementById('cart-total').textContent = `$${total.toFixed(2)}`;

    const container = document.getElementById('cart-items');
    if (!container) return;

    if (cart.length === 0) {
        container.innerHTML = `<p class="text-center text-slate-400 text-xs py-6">Carrito vacío.</p>`;
        return;
    }

    container.innerHTML = cart.map(i => `
        <div class="flex items-center gap-2.5 bg-slate-50 dark:bg-slate-950 p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-[11px]">
            <div class="bg-white p-1 rounded w-7 h-7 flex items-center justify-center shrink-0 border">
                <img src="${i.image}" class="max-h-full max-w-full object-contain">
            </div>
            <div class="flex-grow min-w-0">
                <h5 class="font-bold truncate">${i.title}</h5>
                <p class="text-[9px] text-slate-400">$${i.price.toFixed(2)} x ${i.quantity}</p>
                <div class="flex gap-1 mt-1">
                    <button onclick="subtractCartItem(${i.id})" class="w-4 h-4 bg-slate-200 dark:bg-slate-800 rounded font-bold cursor-pointer">-</button>
                    <button onclick="addToCart(${i.id})" class="w-4 h-4 bg-slate-200 dark:bg-slate-800 rounded font-bold cursor-pointer">+</button>
                    <button onclick="cloneCartItem(${i.id})" class="px-1 h-4 bg-slate-200 dark:bg-slate-800 text-amber-500 rounded text-[8px] font-bold cursor-pointer">Clonar</button>
                    <button onclick="removeCartItem(${i.id})" class="w-4 h-4 bg-red-100 dark:bg-red-950 text-red-500 rounded font-bold cursor-pointer">×</button>
                </div>
            </div>
            <span class="font-black shrink-0">$${(i.price * i.quantity).toFixed(2)}</span>
        </div>
    `).join('');
}

function toggleCartModal(show) { document.getElementById('cart-modal').classList.toggle('hidden', !show); }
function toggleCheckoutModal(show) { document.getElementById('checkout-modal').classList.toggle('hidden', !show); }

function openCheckout() {
    if (cart.length === 0) return alert("El carrito está vacío.");
    toggleCartModal(false);
    toggleCheckoutModal(true);
}

// Procesar Pago e Historial de Ventas
document.getElementById('checkout-form').addEventListener('submit', function(e) {
    e.preventDefault();
    const session = getActiveSession();
    
    const order = {
        id: 'ORD-' + Math.floor(Math.random() * 90000 + 10000),
        client: session ? session.name : "Invitado",
        total: cart.reduce((acc, i) => acc + (i.price * i.quantity), 0),
        date: new Date().toLocaleDateString(),
        status: 'Pendiente' // Estado inicial exigido
    };

    // Incrementar contadores de venta de los productos correspondientes
    let products = getLocalProducts();
    cart.forEach(item => {
        const idx = products.findIndex(p => p.id === item.id);
        if (idx !== -1) products[idx].salesCount += item.quantity;
    });
    saveLocalProducts(products);

    if (navigator.onLine) {
        const orders = getLocalOrders();
        orders.push(order);
        saveLocalOrders(orders);
        alert(`¡Pago Exitoso! Orden registrada: ${order.id}`);
    } else {
        const queue = JSON.parse(localStorage.getItem('cd_offline_queue')) || [];
        queue.push(order);
        localStorage.setItem('cd_offline_queue', JSON.stringify(queue));
        alert(`Operación Offline: Orden ${order.id} en cola. Se enviará al reconectar.`);
    }

    clearCart();
    toggleCheckoutModal(false);
    renderLandingProducts();
});

window.addEventListener('online', () => {
    const queue = JSON.parse(localStorage.getItem('cd_offline_queue')) || [];
    if (queue.length > 0) {
        const orders = getLocalOrders();
        queue.forEach(o => orders.push(o));
        saveLocalOrders(orders);
        localStorage.setItem('cd_offline_queue', JSON.stringify([]));
        alert('🔄 ¡Conexión restaurada! Órdenes offline sincronizadas.');
    }
});

// =========================================================================
// INTERFAZ VISTA ADMIN COMPLETA (MÉTRICAS, CRUD Y HISTORIAL DE VENTAS)
// =========================================================================
function switchAdminTab(tabId) {
    document.querySelectorAll('.admin-tab').forEach(t => t.classList.add('hidden'));
    document.getElementById(`admin-tab-${tabId}`).classList.remove('hidden');
    
    if (tabId === 'crud') renderAdminTable();
    if (tabId === 'sales') renderAdminSales();
    if (tabId === 'dashboard') {
        const orders = getLocalOrders();
        const products = getLocalProducts();

        // 1. Calcular Ingresos
        document.getElementById('metric-earnings').textContent = `$${orders.reduce((acc, o) => acc + o.total, 0).toFixed(2)}`;
        document.getElementById('metric-users-reg').textContent = getLocalUsers().length;
        document.getElementById('metric-users-act').textContent = localStorage.getItem('cd_active_counter');

        // 2. Calcular e inyectar el Top 3 de productos más vendidos
        const topThree = [...products].sort((a,b) => b.salesCount - a.salesCount).slice(0,3);
        document.getElementById('top-products-list').innerHTML = topThree.map((p, idx) => `
            <div class="flex justify-between items-center py-2 text-xs">
                <span class="font-medium text-slate-600 dark:text-slate-400">${idx+1}. ${p.title}</span>
                <span class="bg-amber-500 text-slate-950 font-bold px-2 py-0.5 rounded text-[10px]">${p.salesCount} vendidos</span>
            </div>
        `).join('');
    }
}

function renderAdminTable() {
    const tbody = document.getElementById('admin-table-body');
    if (!tbody) return;
    tbody.innerHTML = getLocalProducts().map(p => `
        <tr class="hover:bg-slate-50 dark:hover:bg-slate-900 border-b border-slate-200 dark:border-slate-800 transition">
            <td class="p-2"><img src="${p.image}" class="w-6 h-6 object-contain bg-white rounded border"></td>
            <td class="p-2 truncate max-w-[140px]">${p.title}</td>
            <td class="p-2 font-bold text-amber-500">$${p.price.toFixed(2)}</td>
            <td class="p-2 text-right space-x-2">
                <button onclick="loadEditCrud(${p.id})" class="text-amber-500 hover:underline cursor-pointer font-bold">Editar</button>
                <button onclick="deleteCrud(${p.id})" class="text-red-500 hover:underline cursor-pointer font-bold">Borrar</button>
            </td>
        </tr>
    `).join('');
}

function renderAdminSales() {
    const tbody = document.getElementById('admin-sales-body');
    if (!tbody) return;
    const orders = getLocalOrders();

    if (orders.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="text-center text-slate-400 py-4 italic">No se han registrado ventas aún.</td></tr>`;
        return;
    }

    tbody.innerHTML = orders.map((o, idx) => `
        <tr class="hover:bg-slate-50 dark:hover:bg-slate-900 border-b border-slate-200 dark:border-slate-800 transition">
            <td class="p-2 font-mono font-bold">${o.id}</td>
            <td class="p-2">${o.client}</td>
            <td class="p-2 font-bold text-green-500">$${o.total.toFixed(2)}</td>
            <td class="p-2 text-slate-400">${o.date}</td>
            <td class="p-2 text-right">
                <select onchange="updateOrderStatus(${idx}, this.value)" class="bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded p-1 text-[11px] font-medium outline-none">
                    <option value="Pendiente" ${o.status === 'Pendiente' ? 'selected' : ''}>⏳ Pendiente</option>
                    <option value="Enviado" ${o.status === 'Enviado' ? 'selected' : ''}>🚚 Enviado</option>
                    <option value="Entregado" ${o.status === 'Entregado' ? 'selected' : ''}>✅ Entregado</option>
                </select>
            </td>
        </tr>
    `).join('');
}

function updateOrderStatus(index, newStatus) {
    let orders = getLocalOrders();
    orders[index].status = newStatus;
    saveLocalOrders(orders);
}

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

function loadEditCrud(id) {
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

function deleteCrud(id) {
    if (confirm('¿Eliminar definitivamente este producto del catálogo local?')) {
        const filtered = getLocalProducts().filter(p => p.id !== id);
        saveLocalProducts(filtered);
        renderAdminTable();
    }
}

function resetCrudForm() {
    document.getElementById('admin-product-form').reset();
    document.getElementById('crud-id').value = '';
    document.getElementById('crud-form-title').textContent = "Añadir Producto";
    document.getElementById('crud-cancel-btn').classList.add('hidden');
}

// =========================================================================
// AUTENTICACIÓN, REGISTRO Y CONFIGURACIÓN DE TEMA REQUERIDA
// =========================================================================
document.getElementById('register-form').addEventListener('submit', function(e) {
    e.preventDefault();
    const name = document.getElementById('reg-name').value;
    const email = document.getElementById('reg-email').value.trim();
    const password = document.getElementById('reg-password').value;
    const role = document.getElementById('reg-role').value;

    let users = getLocalUsers();
    if (users.find(u => u.email === email)) return alert('Este correo ya está registrado.');

    users.push({ name, email, password, role, avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100', address: 'Caracas, Venezuela' });
    saveLocalUsers(users);
    alert('Cuenta creada exitosamente. Procede a iniciar sesión.');
    toggleAuthCard('login');
});

document.getElementById('login-form').addEventListener('submit', function(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    const user = getLocalUsers().find(u => u.email === email && u.password === password);
    if (!user) return alert('Credenciales incorrectas.');

    sessionStorage.setItem('cd_active_session', JSON.stringify(user));
    let act = parseInt(localStorage.getItem('cd_active_counter')) || 0;
    localStorage.setItem('cd_active_counter', (act + 1).toString());

    checkSession();
    navigateTo('landing');
});

document.getElementById('recover-form').addEventListener('submit', function(e) {
    e.preventDefault();
    const email = document.getElementById('recover-email').value.trim();
    let users = getLocalUsers();
    const user = users.find(u => u.email === email);
    if (!user) return alert('El correo no se encuentra registrado.');

    user.password = '123456';
    saveLocalUsers(users);
    alert('Contraseña restablecida por defecto a: 123456');
    toggleAuthCard('login');
});

document.getElementById('profile-form').addEventListener('submit', function(e) {
    e.preventDefault();
    const session = getActiveSession();
    let users = getLocalUsers();
    const user = users.find(u => u.email === session.email);

    if (user) {
        user.name = document.getElementById('prof-name').value;
        user.avatar = document.getElementById('prof-avatar').value;
        user.address = document.getElementById('prof-address').value;
        saveLocalUsers(users);
        sessionStorage.setItem('cd_active_session', JSON.stringify(user));
        checkSession();
        alert('Datos de perfil actualizados.');
    }
});

function checkSession() {
    const session = getActiveSession();
    const btn = document.getElementById('user-btn');
    const adminLink = document.getElementById('nav-admin-link');

    if (session) {
        btn.textContent = `👤 ${session.name.split(' ')[0]}`;
        adminLink.classList.toggle('hidden', session.role !== 'admin');
    } else {
        btn.textContent = "Iniciar Sesión";
        adminLink.classList.add('hidden');
    }
}

function logout() {
    sessionStorage.removeItem('cd_active_session');
    let act = parseInt(localStorage.getItem('cd_active_counter')) || 1;
    localStorage.setItem('cd_active_counter', Math.max(0, act - 1).toString());
    checkSession();
    navigateTo('landing');
}

function handleUserMenuClick() {
    const s = getActiveSession();
    if (s) {
        document.getElementById('prof-name').value = s.name;
        document.getElementById('prof-avatar').value = s.avatar;
        document.getElementById('prof-address').value = s.address;
        navigateTo('profile');
    } else {
        toggleAuthCard('login');
        navigateTo('auth');
    }
}

function toggleAuthCard(card) {
    document.getElementById('card-login').classList.add('hidden');
    document.getElementById('card-register').classList.add('hidden');
    document.getElementById('card-recover').classList.add('hidden');
    document.getElementById(`card-${card}`).classList.remove('hidden');
}

// Alternar Temas con Persistencia (Modo Día / Noche Exigido)
function initTheme() {
    const savedTheme = localStorage.getItem('cd_theme') || 'light';
    if (savedTheme === 'dark') {
        document.documentElement.classList.add('dark');
    } else {
        document.documentElement.classList.remove('dark');
    }
}

function toggleTheme() {
    if (document.documentElement.classList.contains('dark')) {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('cd_theme', 'light');
    } else {
        document.documentElement.classList.add('dark');
        localStorage.setItem('cd_theme', 'dark');
    }
}

function monitorNetwork() {
    const badge = document.getElementById('network-badge');
    const alertBanner = document.getElementById('offline-alert');
    if (navigator.onLine) {
        badge.textContent = "Online";
        badge.className = "px-2.5 py-1 rounded-full text-[10px] font-bold bg-green-500 text-white shadow-sm";
        alertBanner.classList.add('hidden');
    } else {
        badge.textContent = "Offline";
        badge.className = "px-2.5 py-1 rounded-full text-[10px] font-bold bg-red-500 text-white animate-pulse shadow-sm";
        alertBanner.classList.remove('hidden');
    }
}
window.addEventListener('online', monitorNetwork);
window.addEventListener('offline', monitorNetwork);

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(e => console.log(e)); });
}

// Inicio Automático
(async () => {
    initTheme();
    checkSession();
    await seedCatalogData();
    updateCartUI();
    monitorNetwork();
    renderLandingProducts();
})();