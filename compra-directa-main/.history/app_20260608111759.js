// ==========================================
// 1. CONTROL DE TEMAS (DARK / LIGHT MODE)
// ==========================================
function initTheme() {
    const savedTheme = localStorage.getItem('ucab_theme') || 'light';
    if (savedTheme === 'dark') {
        document.documentElement.classList.add('dark');
    } else {
        document.documentElement.classList.remove('dark');
    }
}

function toggleTheme() {
    if (document.documentElement.classList.contains('dark')) {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('ucab_theme', 'light');
    } else {
        document.documentElement.classList.add('dark');
        localStorage.setItem('ucab_theme', 'dark');
    }
}

// ==========================================
// 2. INICIALIZACIÓN DE VARIABLES LOCALSTORAGE
// ==========================================
if (!localStorage.getItem('cd_products')) localStorage.setItem('cd_products', JSON.stringify([]));
if (!localStorage.getItem('cd_users')) localStorage.setItem('cd_users', JSON.stringify([]));
if (!localStorage.getItem('cd_orders')) localStorage.setItem('cd_orders', JSON.stringify([]));
if (!localStorage.getItem('cd_offline_queue')) localStorage.setItem('cd_offline_queue', JSON.stringify([]));
if (!localStorage.getItem('cd_active_counter')) localStorage.setItem('cd_active_counter', '0');
if (!localStorage.getItem('cd_theme')) localStorage.setItem('cd_theme', 'light');

let activeProductId = null; // Para rastrear qué producto se ve en detalle

// ==========================================
// 3. ENRUTADOR SPA CON PROTECCIÓN PERMANENTE
// ==========================================
function navigateTo(viewId, productId = null) {
    const session = JSON.parse(sessionStorage.getItem('ucab_active_session'));
    
    if (viewId === 'admin' && (!session || session.role !== 'admin')) {
        alert('Acceso no autorizado.');
        return navigateTo('landing');
    }

    document.querySelectorAll('.spa-view').forEach(v => v.classList.add('hidden'));
    document.getElementById(`view-${viewId}`).classList.remove('hidden');

    if (viewId === 'shop') renderShopProducts();
    if (viewId === 'admin') renderAdminDashboard();
    if (viewId === 'product-detail' && productId) {
        activeProductId = productId;
        renderProductDetail(productId);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ==========================================
// 4. SEEDER EXTERNO (CONSUMO DE API ONLINE)
// ==========================================
async function seedCatalog() {
    let products = JSON.parse(localStorage.getItem('ucab_products'));
    if (products.length === 0) {
        try {
            const res = await fetch('https://fakestoreapi.com/products');
            const data = await res.json();
            products = data.map(p => ({
                id: p.id,
                title: p.title,
                price: parseFloat(p.price),
                category: p.category,
                image: p.image,
                salesCount: Math.floor(Math.random() * 50), // Ventas simuladas iniciales
                reviews: [
                    { stars: 5, comment: "Excelente calidad de materiales, muy recomendado." },
                    { stars: 4, comment: "Buen producto, cumple con la descripción dada." }
                ]
            }));
            localStorage.setItem('ucab_products', JSON.stringify(products));
        } catch (e) {
            console.log("Offline al iniciar. Se usará inventario vacío hasta conectar.");
        }
    }
    populateFilters();
    renderLandingProducts();
}

// ==========================================
// 5. MÓDULO CATÁLOGO CLIENTE: FILTROS Y CARRITO ADV
// ==========================================
function populateFilters() {
    const products = JSON.parse(localStorage.getItem('ucab_products'));
    const categories = ['all', ...new Set(products.map(p => p.category))];
    const select = document.getElementById('category-filter');
    select.innerHTML = categories.map(c => `<option value="${c}">${c === 'all' ? 'Todas' : c}</option>`).join('');
}

function filterProducts() {
    const query = document.getElementById('search-input').value.toLowerCase();
    const category = document.getElementById('category-filter').value;
    const maxPrice = parseFloat(document.getElementById('price-filter').value) || Infinity;
    const products = JSON.parse(localStorage.getItem('ucab_products'));

    const filtered = products.filter(p => {
        const matchesSearch = p.title.toLowerCase().includes(query);
        const matchesCategory = category === 'all' || p.category === category;
        const matchesPrice = p.price <= maxPrice;
        return matchesSearch && matchesCategory && matchesPrice;
    });

    const grid = document.getElementById('shop-products-grid');
    if (filtered.length === 0) {
        grid.innerHTML = `<p class="col-span-full text-center text-slate-400 py-12">No se encontraron artículos.</p>`;
        return;
    }

    grid.innerHTML = filtered.map(p => `
        <div class="bg-white dark:bg-slate-800 rounded-xl p-4 border dark:border-slate-700 flex flex-col justify-between shadow-sm hover:shadow-md transition">
            <img src="${p.image}" onclick="navigateTo('product-detail', ${p.id})" class="h-36 w-full object-contain mb-3 bg-white rounded cursor-pointer">
            <div>
                <h4 onclick="navigateTo('product-detail', ${p.id})" class="font-bold text-sm truncate cursor-pointer hover:text-blue-500">${p.title}</h4>
                <p class="text-xs text-slate-400 font-bold uppercase mt-1">${p.category}</p>
                <p class="text-base font-black text-slate-900 dark:text-white mt-2">$${p.price.toFixed(2)}</p>
            </div>
            <div class="grid grid-cols-2 gap-2 mt-4">
                <button onclick="addToCart(${p.id})" class="bg-blue-900 text-white font-bold text-xs py-2 rounded-lg cursor-pointer">Agregar</button>
                <button onclick="navigateTo('product-detail', ${p.id})" class="bg-slate-100 dark:bg-slate-700 font-bold text-xs py-2 rounded-lg cursor-pointer">Detalles</button>
            </div>
        </div>
    `).join('');
}

function renderLandingProducts() {
    const products = JSON.parse(localStorage.getItem('ucab_products'));
    const top4 = [...products].sort((a,b) => b.salesCount - a.salesCount).slice(0,4);
    document.getElementById('featured-products-grid').innerHTML = top4.map(p => `
        <div class="bg-white dark:bg-slate-800 rounded-xl p-4 border dark:border-slate-700 flex flex-col justify-between">
            <img src="${p.image}" onclick="navigateTo('product-detail', ${p.id})" class="h-32 w-full object-contain mb-2 bg-white rounded cursor-pointer">
            <h4 class="font-bold text-xs truncate">${p.title}</h4>
            <p class="text-sm font-black text-slate-900 dark:text-white mt-2">$${p.price.toFixed(2)}</p>
            <button onclick="addToCart(${p.id})" class="w-full bg-blue-900 text-white font-bold text-xs py-2 rounded-md mt-2 cursor-pointer">Añadir</button>
        </div>
    `).join('');
}

// Lógica Avanzada Carrito
let cart = JSON.parse(localStorage.getItem('ucab_cart')) || [];

window.addToCart = function(id) {
    const products = JSON.parse(localStorage.getItem('ucab_products'));
    const product = products.find(p => p.id === id);
    const item = cart.find(i => i.id === id);
    if (item) item.quantity++;
    else cart.push({ ...product, quantity: 1 });
    updateCartUI();
};

window.cloneCartItem = function(id) { // Duplicar línea completa
    const item = cart.find(i => i.id === id);
    if (item) item.quantity *= 2;
    updateCartUI();
};

window.subtractCartItem = function(id) {
    const item = cart.find(i => i.id === id);
    if (!item) return;
    item.quantity--;
    if (item.quantity <= 0) removeCartItem(id);
    else updateCartUI();
};

window.removeCartItem = function(id) {
    cart = cart.filter(i => i.id !== id);
    updateCartUI();
};

window.clearCart = function() { cart = []; updateCartUI(); };

function updateCartUI() {
    localStorage.setItem('ucab_cart', JSON.stringify(cart));
    const subtotal = cart.reduce((acc, i) => acc + (i.price * i.quantity), 0);
    
    document.getElementById('cart-count').textContent = cart.reduce((acc, i) => acc + i.quantity, 0);
    document.getElementById('cart-subtotal').textContent = `$${subtotal.toFixed(2)}`;
    document.getElementById('cart-total').textContent = `$${subtotal.toFixed(2)}`;

    const container = document.getElementById('cart-items');
    if (cart.length === 0) {
        container.innerHTML = `<p class="text-center text-slate-400 text-xs py-8">Carrito Vacío.</p>`;
        return;
    }

    container.innerHTML = cart.map(i => `
        <div class="flex items-center gap-3 bg-slate-50 dark:bg-slate-900 p-2.5 rounded-xl border dark:border-slate-700">
            <img src="${i.image}" class="w-10 h-10 object-contain bg-white rounded border">
            <div class="flex-grow min-w-0">
                <h5 class="text-xs font-bold truncate">${i.title}</h5>
                <p class="text-[10px] text-slate-400">$${i.price.toFixed(2)} x ${i.quantity}</p>
                <div class="flex gap-1 mt-1">
                    <button onclick="subtractCartItem(${i.id})" class="w-5 h-5 bg-slate-200 dark:bg-slate-700 rounded text-xs cursor-pointer">-</button>
                    <button onclick="addToCart(${i.id})" class="w-5 h-5 bg-slate-200 dark:bg-slate-700 rounded text-xs cursor-pointer">+</button>
                    <button onclick="cloneCartItem(${i.id})" class="px-1 h-5 bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 rounded text-[9px] font-bold cursor-pointer">Clonar</button>
                    <button onclick="removeCartItem(${i.id})" class="w-5 h-5 bg-red-100 text-red-600 rounded text-xs cursor-pointer">×</button>
                </div>
            </div>
            <span class="text-xs font-black">$${(i.price * i.quantity).toFixed(2)}</span>
        </div>
    `).join('');
}

window.toggleCartModal = function(show) { document.getElementById('cart-modal').classList.toggle('hidden', !show); };
window.toggleCheckoutModal = function(show) { document.getElementById('checkout-modal').classList.toggle('hidden', !show); };

window.openCheckout = function() {
    if (cart.length === 0) return alert("Añade productos primero.");
    toggleCartModal(false);
    toggleCheckoutModal(true);
};

// ==========================================
// 6. PASARELA COLA DE ESPERA (SINCRONIZACIÓN OFFLINE)
// ==========================================
document.getElementById('checkout-form').addEventListener('submit', function(e) {
    e.preventDefault();
    const session = JSON.parse(sessionStorage.getItem('ucab_active_session'));
    const clientName = session ? session.name : "Invitado General";

    const order = {
        id: 'ORD-' + Math.floor(Math.random() * 90000 + 10000),
        client: clientName,
        itemsCount: cart.reduce((acc, i) => acc + i.quantity, 0),
        items: [...cart],
        total: cart.reduce((acc, i) => acc + (i.price * i.quantity), 0),
        status: 'Pendiente',
        date: new Date().toLocaleDateString()
    };

    if (navigator.onLine) {
        // Online: Procesar directamente
        processOrderLocally(order);
        alert(`¡Pago Exitoso! Orden generada: ${order.id}`);
    } else {
        // Offline: Agregar a la cola de sincronización local
        const queue = JSON.parse(localStorage.getItem('ucab_offline_queue'));
        queue.push(order);
        localStorage.setItem('ucab_offline_queue', JSON.stringify(queue));
        alert(`⚠️ Compra en espera. Detectamos que estás sin conexión. Tu orden ${order.id} se procesará automáticamente al recuperar red.`);
    }

    // Impactar en conteo de ventas de artículos
    const products = JSON.parse(localStorage.getItem('ucab_products'));
    cart.forEach(item => {
        const p = products.find(prod => prod.id === item.id);
        if (p) p.salesCount += item.quantity;
    });
    localStorage.setItem('ucab_products', JSON.stringify(products));

    clearCart();
    toggleCheckoutModal(false);
    renderLandingProducts();
});

function processOrderLocally(order) {
    const orders = JSON.parse(localStorage.getItem('ucab_orders'));
    orders.push(order);
    localStorage.setItem('ucab_orders', JSON.stringify(orders));
}

// Sincronización automática de red
window.addEventListener('online', function() {
    const queue = JSON.parse(localStorage.getItem('ucab_offline_queue'));
    if (queue.length > 0) {
        console.log(`Sincronizando ${queue.length} compras retenidas en modo offline...`);
        queue.forEach(order => processOrderLocally(order));
        localStorage.setItem('ucab_offline_queue', JSON.stringify([]));
        alert('🎉 ¡Conexión restablecida! Tus compras retenidas en la cola offline se sincronizaron con éxito.');
        if (!document.getElementById('view-admin').classList.contains('hidden')) renderAdminDashboard();
    }
});

// ==========================================
// 7. VISTA DETALLE Y VALORACIONES (FEEDBACK)
// ==========================================
function renderProductDetail(id) {
    const products = JSON.parse(localStorage.getItem('ucab_products'));
    const p = products.find(prod => prod.id === id);
    if (!p) return;

    document.getElementById('detail-img').src = p.image;
    document.getElementById('detail-category').textContent = p.category;
    document.getElementById('detail-title').textContent = p.title;
    document.getElementById('detail-price').textContent = `$${p.price.toFixed(2)}`;
    document.getElementById('detail-add-btn').onclick = () => addToCart(p.id);

    // Calcular estrellas promedio
    const avg = p.reviews.length > 0 ? (p.reviews.reduce((acc, r) => acc + parseInt(r.stars), 0) / p.reviews.length).toFixed(1) : 0;
    document.getElementById('detail-stars').textContent = `⭐ ${avg} (${p.reviews.length} opiniones)`;

    // Lista de opiniones
    const container = document.getElementById('reviews-container');
    if (p.reviews.length === 0) {
        container.innerHTML = `<p class="text-xs text-slate-400">Sin reseñas. ¡Sé el primero en calificar!</p>`;
    } else {
        container.innerHTML = p.reviews.map(r => `
            <div class="bg-slate-50 dark:bg-slate-900 p-3 rounded-lg text-xs border dark:border-slate-700">
                <div class="text-amber-500 font-bold mb-1">${'⭐'.repeat(r.stars)}</div>
                <p class="text-slate-600 dark:text-slate-300 italic">"${r.comment}"</p>
            </div>
        `).join('');
    }
}

document.getElementById('review-form').addEventListener('submit', function(e) {
    e.preventDefault();
    const stars = parseInt(document.getElementById('review-stars').value);
    const comment = document.getElementById('review-comment').value;

    const products = JSON.parse(localStorage.getItem('ucab_products'));
    const p = products.find(prod => prod.id === activeProductId);
    
    if (p) {
        p.reviews.push({ stars, comment });
        localStorage.setItem('ucab_products', JSON.stringify(products));
        renderProductDetail(activeProductId);
        this.reset();
    }
});

// ==========================================
// 8. PANEL DE ADMINISTRACIÓN COMPLETO & MÉTRICAS
// ==========================================
function switchAdminTab(tabId) {
    document.querySelectorAll('.admin-tab').forEach(t => t.classList.add('hidden'));
    document.getElementById(`admin-tab-${tabId}`).classList.remove('hidden');

    document.querySelectorAll('[id^="tab-btn-"]').forEach(b => {
        b.className = "font-bold text-slate-400 pb-1 cursor-pointer";
    });
    document.getElementById(`tab-btn-${tabId}`).className = "font-bold border-b-2 border-blue-900 text-blue-900 dark:text-amber-400 dark:border-amber-400 pb-1 cursor-pointer";

    if (tabId === 'crud') renderAdminTable();
    if (tabId === 'sales') renderSalesTable();
    if (tabId === 'dashboard') renderAdminDashboard();
}

function renderAdminDashboard() {
    const orders = JSON.parse(localStorage.getItem('ucab_orders'));
    const products = JSON.parse(localStorage.getItem('ucab_products'));
    const users = JSON.parse(localStorage.getItem('ucab_users'));

    // Métricas Simples
    const totalEarnings = orders.reduce((acc, o) => acc + o.total, 0);
    document.getElementById('metric-earnings').textContent = `$${totalEarnings.toFixed(2)}`;
    document.getElementById('metric-users-reg').textContent = users.length;
    document.getElementById('metric-users-act').textContent = localStorage.getItem('ucab_active_counter');

    // Gráfico / Barras de los 3 Más Vendidos
    const top3 = [...products].sort((a,b) => b.salesCount - a.salesCount).slice(0,3);
    const chartContainer = document.getElementById('top-products-chart');
    
    if(top3.length === 0 || top3[0].salesCount === 0) {
        chartContainer.innerHTML = `<p class="text-xs text-slate-400">Sin datos de ventas procesadas aún.</p>`;
    } else {
        const maxSales = top3[0].salesCount || 1;
        chartContainer.innerHTML = top3.map(p => {
            const percentage = Math.min(100, (p.salesCount / maxSales) * 100);
            return `
                <div class="text-xs">
                    <div class="flex justify-between font-bold text-slate-600 dark:text-slate-300 mb-1">
                        <span class="truncate max-w-xs">${p.title}</span>
                        <span>${p.salesCount} uds.</span>
                    </div>
                    <div class="w-full bg-slate-100 dark:bg-slate-700 h-3 rounded-full overflow-hidden">
                        <div class="bg-amber-500 h-full" style="width: ${percentage}%"></div>
                    </div>
                </div>
            `;
        }).join('');
    }
}

// Historial y Gestión de Envío
function renderSalesTable() {
    const orders = JSON.parse(localStorage.getItem('ucab_orders'));
    const tbody = document.getElementById('sales-table-body');

    if(orders.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="p-4 text-center text-slate-400">Ninguna orden registrada.</td></tr>`;
        return;
    }

    tbody.innerHTML = orders.map((o, idx) => `
        <tr class="hover:bg-slate-50 dark:hover:bg-slate-900">
            <td class="p-3 font-bold text-blue-600">${o.id}</td>
            <td class="p-3">${o.client}</td>
            <td class="p-3 max-w-xs truncate">${o.items.map(i => i.title + ` (${i.quantity})`).join(', ')}</td>
            <td class="p-3 font-black">$${o.total.toFixed(2)}</td>
            <td class="p-3">
                <select onchange="updateOrderStatus(${idx}, this.value)" class="border rounded p-1 text-xs dark:bg-slate-800 bg-white">
                    <option value="Pendiente" ${o.status === 'Pendiente' ? 'selected' : ''}>⏳ Pendiente</option>
                    <option value="Enviado" ${o.status === 'Enviado' ? 'selected' : ''}>🚚 Enviado</option>
                    <option value="Entregado" ${o.status === 'Entregado' ? 'selected' : ''}>✅ Entregado</option>
                </select>
            </td>
        </tr>
    `).join('');
}

window.updateOrderStatus = function(index, newStatus) {
    const orders = JSON.parse(localStorage.getItem('ucab_orders'));
    orders[index].status = newStatus;
    localStorage.setItem('ucab_orders', JSON.stringify(orders));
    alert(`Estado actualizado a ${newStatus}`);
};

// CRUD Mantenimiento de Inventario
const adminProductForm = document.getElementById('admin-product-form');
adminProductForm.addEventListener('submit', function(e) {
    e.preventDefault();
    const id = document.getElementById('crud-id').value;
    const title = document.getElementById('crud-title').value;
    const price = parseFloat(document.getElementById('crud-price').value);
    const category = document.getElementById('crud-category').value;
    const image = document.getElementById('crud-image').value;

    const products = JSON.parse(localStorage.getItem('ucab_products'));

    if (id) {
        const index = products.findIndex(p => p.id === parseInt(id));
        if (index !== -1) products[index] = { ...products[index], title, price, category, image };
    } else {
        const newProduct = {
            id: products.length > 0 ? Math.max(...products.map(p => p.id)) + 1 : 1,
            title, price, category, image, salesCount: 0, reviews: []
        };
        products.push(newProduct);
    }
    localStorage.setItem('ucab_products', JSON.stringify(products));
    resetCrudForm();
    populateFilters();
    renderShopProducts();
    renderAdminTable();
    alert('Inventario sincronizado.');
});

function renderAdminTable() {
    const products = JSON.parse(localStorage.getItem('ucab_products'));
    document.getElementById('admin-table-body').innerHTML = products.map(p => `
        <tr class="hover:bg-slate-50 dark:hover:bg-slate-900 border-b border-slate-100 dark:border-slate-700">
            <td class="p-2"><img src="${p.image}" class="w-8 h-8 object-contain bg-white rounded border"></td>
            <td class="p-2 font-medium truncate max-w-xs">${p.title}</td>
            <td class="p-2 font-bold">$${p.price.toFixed(2)}</td>
            <td class="p-2 text-right space-x-2">
                <button onclick="loadEditCrud(${p.id})" class="text-blue-500 font-bold cursor-pointer">Editar</button>
                <button onclick="deleteCrud(${p.id})" class="text-red-500 font-bold cursor-pointer">Eliminar</button>
            </td>
        </tr>
    `).join('');
}

window.loadEditCrud = function(id) {
    const products = JSON.parse(localStorage.getItem('ucab_products'));
    const p = products.find(prod => prod.id === id);
    if (!p) return;
    document.getElementById('crud-id').value = p.id;
    document.getElementById('crud-title').value = p.title;
    document.getElementById('crud-price').value = p.price;
    document.getElementById('crud-category').value = p.category;
    document.getElementById('crud-image').value = p.image;
    document.getElementById('crud-form-title').textContent = "Editar Artículo";
    document.getElementById('crud-cancel-btn').classList.remove('hidden');
};

window.deleteCrud = function(id) {
    if (confirm('¿Eliminar producto?')) {
        let products = JSON.parse(localStorage.getItem('ucab_products'));
        products = products.filter(p => p.id !== id);
        localStorage.setItem('ucab_products', JSON.stringify(products));
        populateFilters();
        renderShopProducts();
        renderAdminTable();
    }
};

window.resetCrudForm = function() {
    adminProductForm.reset();
    document.getElementById('crud-id').value = '';
    document.getElementById('crud-form-title').textContent = "Añadir Artículo";
    document.getElementById('crud-cancel-btn').classList.add('hidden');
};

// ==========================================
// 9. AUTENTICACIÓN, NEWSLETTER Y REDES
// ==========================================
document.getElementById('register-form').addEventListener('submit', function(e) {
    e.preventDefault();
    const name = document.getElementById('reg-name').value;
    const email = document.getElementById('reg-email').value.trim();
    const password = document.getElementById('reg-password').value;
    const role = document.getElementById('reg-role').value;

    const users = JSON.parse(localStorage.getItem('ucab_users'));
    if (users.find(u => u.email === email)) return alert('Ya registrado.');

    users.push({ name, email, password, role, avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150', address: 'Caracas, Venezuela' });
    localStorage.setItem('ucab_users', JSON.stringify(users));
    alert('Registrado. Por favor inicia sesión.');
    toggleAuthCard('login');
});

document.getElementById('login-form').addEventListener('submit', function(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    const users = JSON.parse(localStorage.getItem('ucab_users'));
    const user = users.find(u => u.email === email && u.password === password);

    if (!user) return alert('Credenciales no válidas.');

    sessionStorage.setItem('ucab_active_session', JSON.stringify(user));
    
    // Incrementar contador de usuarios activos en LocalStorage
    let act = parseInt(localStorage.getItem('ucab_active_counter')) || 0;
    localStorage.setItem('ucab_active_counter', (act + 1).toString());

    alert(`Sesión activa: ${user.name}`);
    checkSession();
    navigateTo('landing');
});

function checkSession() {
    const session = JSON.parse(sessionStorage.getItem('ucab_active_session'));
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

window.logout = function() {
    sessionStorage.removeItem('ucab_active_session');
    let act = parseInt(localStorage.getItem('ucab_active_counter')) || 1;
    localStorage.setItem('ucab_active_counter', Math.max(0, act - 1).toString());
    checkSession();
    navigateTo('landing');
};

function handleUserMenuClick() {
    if (sessionStorage.getItem('ucab_active_session')) {
        const s = JSON.parse(sessionStorage.getItem('ucab_active_session'));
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

// Monitoreo de Red Visual
function monitorNetwork() {
    const badge = document.getElementById('network-badge');
    const alertBanner = document.getElementById('offline-alert');
    if (navigator.onLine) {
        badge.textContent = "Online";
        badge.className = "px-3 py-1 rounded-full text-xs font-bold bg-green-500 text-white";
        alertBanner.classList.add('hidden');
    } else {
        badge.textContent = "Offline";
        badge.className = "px-3 py-1 rounded-full text-xs font-bold bg-red-500 text-white animate-pulse";
        alertBanner.classList.remove('hidden');
    }
}
window.addEventListener('online', monitorNetwork);
window.addEventListener('offline', monitorNetwork);

// Registro Service Worker PWA
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(e => console.log(e)); });
}

// Carga Inicial
(async () => {
    initTheme();
    checkSession();
    await seedCatalog();
    updateCartUI();
    monitorNetwork();
})();