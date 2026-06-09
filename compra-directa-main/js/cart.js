import { getLocalProducts, saveLocalProducts, getLocalOrders, saveLocalOrders, getActiveSession } from './storage.js';
import { toggleCheckoutModal, toggleCartModal } from './ui.js';
import { renderLandingProducts } from './catalog.js';

let cart = JSON.parse(localStorage.getItem('cd_cart')) || [];

export function addToCart(id) {
    const product = getLocalProducts().find(p => p.id === id);
    if (!product) return;

    const item = cart.find(i => i.id === id);
    if (item) item.quantity++;
    else cart.push({ ...product, quantity: 1 });
    updateCartUI();
}

export function subtractCartItem(id) {
    const item = cart.find(i => i.id === id);
    if (!item) return;
    item.quantity--;
    if (item.quantity <= 0) removeCartItem(id);
    else updateCartUI();
}

export function cloneCartItem(id) {
    const item = cart.find(i => i.id === id);
    if (item) item.quantity *= 2;
    updateCartUI();
}

export function removeCartItem(id) {
    cart = cart.filter(i => i.id !== id);
    updateCartUI();
}

export function clearCart() { 
    cart = []; 
    updateCartUI(); 
}

export function updateCartUI() {
    localStorage.setItem('cd_cart', JSON.stringify(cart));
    const total = cart.reduce((acc, i) => acc + (i.price * i.quantity), 0);
    
    document.getElementById('cart-count').textContent = cart.reduce((acc, i) => acc + i.quantity, 0);
    document.getElementById('cart-subtotal').textContent = `$${total.toFixed(2)}`;
    document.getElementById('cart-total').textContent = `$${total.toFixed(2)}`;

    const container = document.getElementById('cart-items');
    if (!container) return;

    if (cart.length === 0) {
        container.innerHTML = `<p class="text-center text-slate-400 text-sm py-10 italic">Tu carrito está vacío.</p>`;
        return;
    }

    container.innerHTML = cart.map(i => `
        <div class="flex items-center gap-4 py-3 border-b border-slate-100 dark:border-darkBorder last:border-0">
            <div class="w-12 h-12 flex items-center justify-center shrink-0">
                <img src="${i.image}" class="max-h-full max-w-full object-contain">
            </div>
            <div class="flex-grow min-w-0">
                <h5 class="font-medium text-sm truncate text-slate-900 dark:text-slate-100">${i.title}</h5>
                <p class="text-[10px] text-slate-500 mb-1">$${i.price.toFixed(2)} x ${i.quantity}</p>
                <div class="flex gap-2">
                    <button onclick="window.cd.subtractCartItem(${i.id})" class="text-slate-400 hover:text-slate-800 dark:hover:text-white transition-colors cursor-pointer text-xs font-bold px-1">-</button>
                    <button onclick="window.cd.addToCart(${i.id})" class="text-slate-400 hover:text-slate-800 dark:hover:text-white transition-colors cursor-pointer text-xs font-bold px-1">+</button>
                    <button onclick="window.cd.cloneCartItem(${i.id})" class="text-primary hover:text-primaryHover transition-colors cursor-pointer text-[10px] uppercase font-bold tracking-wider px-1">Clonar</button>
                    <button onclick="window.cd.removeCartItem(${i.id})" class="text-red-500 hover:text-red-600 transition-colors cursor-pointer text-xs font-bold px-1">×</button>
                </div>
            </div>
            <span class="font-semibold text-sm text-slate-900 dark:text-slate-100 shrink-0">$${(i.price * i.quantity).toFixed(2)}</span>
        </div>
    `).join('');
}

export function openCheckout() {
    if (cart.length === 0) return alert("El carrito está vacío.");
    toggleCartModal(false);
    toggleCheckoutModal(true);
}

export function initCartEvents() {
    document.getElementById('checkout-form').addEventListener('submit', function(e) {
        e.preventDefault();
        const session = getActiveSession();
        
        const order = {
            id: 'ORD-' + Math.floor(Math.random() * 90000 + 10000),
            client: session ? session.name : "Invitado",
            total: cart.reduce((acc, i) => acc + (i.price * i.quantity), 0),
            date: new Date().toLocaleDateString(),
            status: 'Pendiente'
        };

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
            alert(`Modo Offline: La orden ${order.id} se ha guardado en cola y se procesará al recuperar conexión.`);
        }

        clearCart();
        toggleCheckoutModal(false);
        renderLandingProducts();
    });

    // Sincronización offline
    window.addEventListener('online', () => {
        const queue = JSON.parse(localStorage.getItem('cd_offline_queue')) || [];
        if (queue.length > 0) {
            const orders = getLocalOrders();
            queue.forEach(o => orders.push(o));
            saveLocalOrders(orders);
            localStorage.setItem('cd_offline_queue', JSON.stringify([]));
            alert('🔄 ¡Conexión restaurada! Las órdenes offline se han sincronizado con éxito.');
        }
    });
}
