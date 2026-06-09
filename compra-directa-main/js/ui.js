import { getActiveSession } from './storage.js';
import { renderShopProducts, renderLandingProducts } from './catalog.js';
import { switchAdminTab } from './admin.js';

export function navigateTo(viewId, productId = null) {
    const session = getActiveSession();

    if (viewId === 'admin' && (!session || session.role !== 'admin')) {
        alert('Acceso denegado: Este módulo está restringido exclusivamente a Administradores.');
        return navigateTo('landing');
    }

    document.querySelectorAll('.spa-view').forEach(v => v.classList.add('hidden'));
    const view = document.getElementById(`view-${viewId}`);
    if(view) view.classList.remove('hidden');

    if (viewId === 'shop') renderShopProducts();
    if (viewId === 'landing') renderLandingProducts();
    if (viewId === 'admin') switchAdminTab('dashboard');
    if (viewId === 'product-detail' && productId) {
        import('./catalog.js').then(m => m.renderProductDetail(productId));
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

export function initTheme() {
    const savedTheme = localStorage.getItem('cd_theme') || 'light';
    if (savedTheme === 'dark') {
        document.documentElement.classList.add('dark');
    } else {
        document.documentElement.classList.remove('dark');
    }
}

export function toggleTheme() {
    if (document.documentElement.classList.contains('dark')) {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('cd_theme', 'light');
    } else {
        document.documentElement.classList.add('dark');
        localStorage.setItem('cd_theme', 'dark');
    }
}

export function monitorNetwork() {
    const badge = document.getElementById('network-badge');
    const alertBanner = document.getElementById('offline-alert');
    if (navigator.onLine) {
        badge.textContent = "Online";
        badge.className = "px-2.5 py-1 text-[10px] font-bold text-green-500 bg-green-500/10 rounded border border-green-500/20";
        alertBanner.classList.add('hidden');
    } else {
        badge.textContent = "Offline";
        badge.className = "px-2.5 py-1 text-[10px] font-bold text-red-500 bg-red-500/10 rounded border border-red-500/20 animate-pulse";
        alertBanner.classList.remove('hidden');
    }
}

export function toggleCartModal(show) { 
    document.getElementById('cart-modal').classList.toggle('hidden', !show); 
}

export function toggleCheckoutModal(show) { 
    document.getElementById('checkout-modal').classList.toggle('hidden', !show); 
}

export function toggleAuthCard(card) {
    document.getElementById('card-login').classList.add('hidden');
    document.getElementById('card-register').classList.add('hidden');
    document.getElementById('card-recover').classList.add('hidden');
    document.getElementById(`card-${card}`).classList.remove('hidden');
}
