// =========================================================================
// VARIABLES GLOBALES Y CONTROL DE PERSISTENCIA LOCAL (Estructura Unificada)
// =========================================================================
if (!localStorage.getItem('cd_products')) localStorage.setItem('cd_products', JSON.stringify([]));
if (!localStorage.getItem('cd_users')) localStorage.setItem('cd_users', JSON.stringify([]));
if (!localStorage.getItem('cd_orders')) localStorage.setItem('cd_orders', JSON.stringify([]));
if (!localStorage.getItem('cd_offline_queue')) localStorage.setItem('cd_offline_queue', JSON.stringify([]));
if (!localStorage.getItem('cd_active_counter')) localStorage.setItem('cd_active_counter', '0');

// Poblado por primera vez desde la API externa
async function seedCatalogData() {
    let products = JSON.parse(localStorage.getItem('cd_products'));
    
    if (!products || products.length === 0) {
        console.log("Poblando catálogo desde fakestoreapi.com por primera vez...");
        try {
            const response = await fetch('https://fakestoreapi.com/products');
            const data = await response.json();
            
            // Transformar datos agregando propiedades para la gestión local del CRUD, ventas y reseñas
            products = data.map(p => ({
                id: p.id,
                title: p.title,
                price: parseFloat(p.price),
                category: p.category,
                image: p.image,
                salesCount: Math.floor(Math.random() * 40) + 5, // Semilla para métricas de lo más vendido
                reviews: [
                    { stars: 5, user: "Carlos M.", comment: "Excelente producto, superó mis expectativas." },
                    { stars: 4, user: "Elena R.", comment: "Buena relación calidad-precio." }
                ]
            }));
            localStorage.setItem('cd_products', JSON.stringify(products));
        } catch (error) {
            console.error("Error consumiendo la API externa en la carga inicial.", error);
        }
    }
}

// Retorna los productos del localStorage
function getLocalProducts() {
    return JSON.parse(localStorage.getItem('cd_products')) || [];
}

// Guarda los productos en el localStorage
function saveLocalProducts(products) {
    localStorage.setItem('cd_products', JSON.stringify(products));
}

// Manejo de Órdenes Históricas (Ventas)
function getLocalOrders() {
    return JSON.parse(localStorage.getItem('cd_orders')) || [];
}

function saveLocalOrders(orders) {
    localStorage.setItem('cd_orders', JSON.stringify(orders));
}

// Manejo de Usuarios y Sesiones
function getLocalUsers() {
    return JSON.parse(localStorage.getItem('cd_users')) || [];
}

function saveLocalUsers(users) {
    localStorage.setItem('cd_users', JSON.stringify(users));
}

function getActiveSession() {
    return JSON.parse(sessionStorage.getItem('cd_active_session')) || null;
}