// CONSTANTES Y CONFIGURACIÓN INICIAL
const API_URL = "https://fakestoreapi.com/products";

// Inicializar el almacenamiento local al arrancar la aplicación
if (!localStorage.getItem("products_db")) localStorage.setItem("products_db", JSON.stringify([]));
if (!localStorage.getItem("users_db")) {
    // Cuentas por defecto para pruebas rápidas
    const defaultUsers = [
        { username: "admin", password: "123", role: "Administrador" },
        { username: "cliente", password: "123", role: "Cliente" }
    ];
    localStorage.setItem("users_db", JSON.stringify(defaultUsers));
}

// ESTADO GLOBAL DE LA APLICACIÓN
let products = [];
let currentUser = JSON.parse(sessionStorage.getItem("current_session")) || null;

document.addEventListener("DOMContentLoaded", () => {
    initApp();
    setupNetworkStatus();
});

// INITIALIZACIÓN DE LA APP
async function initApp() {
    updateAuthUI();
    await loadProductsData();
    populateCategoriesFilter();
    renderLandingFeatured();
    renderCatalog(products);
    showSection('landing'); // Vista inicial
}

// 1. GESTIÓN Y CONSUMO DE DATOS DE LA API / LOCALSTORAGE
async function loadProductsData() {
    let localData = JSON.parse(localStorage.getItem("products_db"));
    
    // Si la base de datos local de productos está vacía, consume de la API por primera vez
    if (!localData || localData.length === 0) {
        try {
            console.log("Cargando datos desde la API externa por primera vez...");
            const response = await fetch(API_URL);
            const data = await response.get();
            
            // Estructuramos o clonamos la información de la API externa
            localStorage.setItem("products_db", JSON.stringify(data));
            products = data;
        } catch (error) {
            console.error("Error consumiendo la API externa: ", error);
            products = [];
        }
    } else {
        console.log("Cargando datos desde persistencia local.");
        products = localData;
    }
}

// 2. ENRUTADOR Y MANEJO DE VISTAS (SPA)
function showSection(sectionId) {
    document.querySelectorAll('.view-section').forEach(section => {
        section.classList.add('hidden');
    });
    
    const target = document.getElementById(`view-${sectionId}`);
    if (target) target.classList.remove('hidden');
}

// Cambiar pestañas del módulo de autenticación
function toggleAuthTab(mode) {
    const tabLogin = document.getElementById('tab-login');
    const tabRegister = document.getElementById('tab-register');
    const formLogin = document.getElementById('form-login');
    const formRegister = document.getElementById('form-register');

    if (mode === 'login') {
        tabLogin.className = "w-1/2 pb-2 font-bold text-blue-600 border-b-2 border-blue-600 text-center";
        tabRegister.className = "w-1/2 pb-2 font-bold text-gray-500 text-center";
        formLogin.classList.remove('hidden');
        formRegister.classList.add('hidden');
    } else {
        tabRegister.className = "w-1/2 pb-2 font-bold text-green-600 border-b-2 border-green-600 text-center";
        tabLogin.className = "w-1/2 pb-2 font-bold text-gray-500 text-center";
        formRegister.classList.remove('hidden');
        formLogin.classList.add('hidden');
    }
}

// 3. MÓDULO DE AUTENTICACIÓN Y ROLES (CREAR NUEVOS USUARIOS)
function handleRegister(e) {
    e.preventDefault();
    const userIn = document.getElementById('reg-username').value.trim();
    const passIn = document.getElementById('reg-password').value;
    const roleIn = document.getElementById('reg-role').value;

    let users = JSON.parse(localStorage.getItem("users_db")) || [];

    // Validar si el usuario ya existe
    if (users.some(u => u.username.toLowerCase() === userIn.toLowerCase())) {
        alert("¡Error! Este nombre de usuario ya está registrado.");
        return;
    }

    // Agregar nuevo usuario guardando explícitamente su ROL
    const newUser = { username: userIn, password: passIn, role: roleIn };
    users.push(newUser);
    localStorage.setItem("users_db", JSON.stringify(users));

    alert(`Usuario registrado con éxito como: ${roleIn}`);
    document.getElementById('form-register').reset();
    toggleAuthTab('login');
}

function handleLogin(e) {
    e.preventDefault();
    const userIn = document.getElementById('login-username').value.trim();
    const passIn = document.getElementById('login-password').value;

    let users = JSON.parse(localStorage.getItem("users_db")) || [];
    const foundUser = users.find(u => u.username === userIn && u.password === passIn);

    if (foundUser) {
        currentUser = foundUser;
        sessionStorage.setItem("current_session", JSON.stringify(currentUser));
        alert(`Bienvenido de nuevo, ${currentUser.username} (${currentUser.role})`);
        document.getElementById('form-login').reset();
        updateAuthUI();
        showSection('landing');
    } else {
        alert("Credenciales inválidas. Inténtalo de nuevo.");
    }
}

function logout() {
    currentUser = null;
    sessionStorage.removeItem("current_session");
    updateAuthUI();
    alert("Sesión cerrada con éxito.");
    showSection('landing');
}

function updateAuthUI() {
    const navUserInfo = document.getElementById('nav-user-info');
    const btnLoginNav = document.getElementById('btn-login-nav');
    const btnLogout = document.getElementById('btn-logout');

    if (currentUser) {
        navUserInfo.textContent = `${currentUser.username} [${currentUser.role}]`;
        navUserInfo.classList.remove('hidden');
        btnLogout.classList.remove('hidden');
        btnLoginNav.classList.add('hidden');
    } else {
        navUserInfo.classList.add('hidden');
        btnLogout.classList.add('hidden');
        btnLoginNav.classList.remove('hidden');
    }
}

// 4. RENDERIZADO Y CONTROL DEL CATÁLOGO
function renderLandingFeatured() {
    const container = document.getElementById('featured-products-container');
    if (!container) return;
    container.innerHTML = "";
    
    // Tomamos los primeros 4 artículos indexados de la base de datos local
    const featured = products.slice(0, 4);
    featured.forEach(prod => {
        container.innerHTML += createProductCard(prod);
    });
}

function renderCatalog(items) {
    const container = document.getElementById('catalog-products-container');
    if (!container) return;
    container.innerHTML = "";

    if (items.length === 0) {
        container.innerHTML = `<div class="col-span-full text-center text-gray-500 py-8">No se encontraron productos coincidentes.</div>`;
        return;
    }

    items.forEach(prod => {
        container.innerHTML += createProductCard(prod);
    });
}

function createProductCard(prod) {
    return `
        <div class="bg-white p-4 rounded-xl shadow border border-gray-100 flex flex-col justify-between hover:shadow-md transition">
            <div>
                <div class="w-full h-40 flex items-center justify-center overflow-hidden mb-3 bg-gray-50 rounded">
                    <img src="${prod.image}" alt="${prod.title}" class="max-h-full max-w-full object-contain mix-blend-multiply">
                </div>
                <span class="text-xs font-bold text-blue-500 uppercase tracking-widest">${prod.category}</span>
                <h3 class="font-bold text-gray-800 text-sm line-clamp-2 mt-1 min-h-[40px]">${prod.title}</h3>
            </div>
            <div class="mt-4">
                <div class="flex items-center justify-between">
                    <span class="text-xl font-extrabold text-gray-900">$${prod.price}</span>
                </div>
                <button onclick="alert('Funcionalidad del carrito para ${prod.title.replace(/'/g, "\\'")} próximamente')" class="w-full mt-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold py-2 px-4 rounded-lg transition">
                    Agregar al Carrito
                </button>
            </div>
        </div>
    `;
}

// Llenado de categorías de forma dinámica
function populateCategoriesFilter() {
    const select = document.getElementById('filter-category');
    if (!select) return;
    
    const categories = ['all', ...new Set(products.map(p => p.category))];
    select.innerHTML = "";
    categories.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat;
        option.textContent = cat === 'all' ? 'Todas las Categorías' : cat.charAt(0).toUpperCase() + cat.slice(1);
        select.appendChild(option);
    });
}

// Filtros combinados en tiempo real (Buscador, Categoría y Precio)
function filterProducts() {
    const searchVal = document.getElementById('search-bar').value.toLowerCase();
    const catVal = document.getElementById('filter-category').value;
    const priceVal = document.getElementById('filter-price').value;

    let filtered = products.filter(prod => {
        const matchesSearch = prod.title.toLowerCase().includes(searchVal) || prod.description.toLowerCase().includes(searchVal);
        const matchesCat = (catVal === 'all') || (prod.category === catVal);
        
        let matchesPrice = true;
        if (priceVal === 'low') matchesPrice = prod.price < 50;
        else if (priceVal === 'mid') matchesPrice = prod.price >= 50 && prod.price <= 100;
        else if (priceVal === 'high') matchesPrice = prod.price > 100;

        return matchesSearch && matchesCat && matchesPrice;
    });

    renderCatalog(filtered);
}

// 5. MANEJO DE CONEXIÓN ONLINE / OFFLINE EN TIEMPO REAL
function setupNetworkStatus() {
    const statusBox = document.getElementById('connection-status');
    const statusDot = document.getElementById('status-dot');
    const statusText = document.getElementById('status-text');

    function updateStatusUI() {
        if (navigator.onLine) {
            statusBox.className = "flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-green-900 text-green-200";
            statusDot.className = "w-2.5 h-2.5 rounded-full bg-green-400 animate-pulse";
            statusText.textContent = "Modo Online";
        } else {
            statusBox.className = "flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-red-900 text-red-200";
            statusDot.className = "w-2.5 h-2.5 rounded-full bg-red-400";
            statusText.textContent = "Modo Offline";
        }
    }

    window.addEventListener('online', updateStatusUI);
    window.addEventListener('offline', updateStatusUI);
    updateStatusUI(); // Verificación inicial
}

// REGISTRO DEL SERVICE WORKER PARA CAPACIDAD OFFLINE
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js')
            .then(reg => console.log('Service Worker registrado de forma exitosa.', reg.scope))
            .catch(err => console.error('Fallo al registrar el Service Worker:', err));
    });
}