import { seedCatalogData } from './storage.js';
import { initTheme, toggleTheme, monitorNetwork, navigateTo, toggleAuthCard, toggleCartModal, toggleCheckoutModal } from './ui.js';
import { checkSession, handleUserMenuClick, logout, initAuthEvents } from './auth.js';
import { renderLandingProducts, initCatalogEvents } from './catalog.js';
import { addToCart, subtractCartItem, cloneCartItem, removeCartItem, clearCart, openCheckout, updateCartUI, initCartEvents } from './cart.js';
import { switchAdminTab, loadEditCrud, deleteCrud, resetCrudForm, updateOrderStatus, initAdminEvents } from './admin.js';

// Exponer funciones globales para los eventos inline del HTML
window.cd = {
    navigateTo,
    toggleTheme,
    handleUserMenuClick,
    toggleAuthCard,
    logout,
    toggleCartModal,
    toggleCheckoutModal,
    addToCart,
    subtractCartItem,
    cloneCartItem,
    removeCartItem,
    clearCart,
    openCheckout,
    switchAdminTab,
    loadEditCrud,
    deleteCrud,
    resetCrudForm,
    updateOrderStatus
};

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => { 
        navigator.serviceWorker.register('./sw.js').catch(e => console.log(e)); 
    });
}

// Inicio Automático
(async () => {
    initTheme();
    checkSession();
    await seedCatalogData();
    updateCartUI();
    
    // Listeners
    window.addEventListener('online', monitorNetwork);
    window.addEventListener('offline', monitorNetwork);
    monitorNetwork();
    
    // Inicializar eventos de formularios
    initAuthEvents();
    initCatalogEvents();
    initCartEvents();
    initAdminEvents();
    
    renderLandingProducts();
})();
