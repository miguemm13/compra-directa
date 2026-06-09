/**
 * Obtiene la lista de usuarios guardados en el almacenamiento local.
 * Si no hay ninguno, devuelve un arreglo vacío.
 */
export function obtenerUsuariosLocales() {
    return JSON.parse(localStorage.getItem('cd_usuarios')) || [];
}

/**
 * Guarda la lista de usuarios en el almacenamiento local.
 */
export function guardarUsuariosLocales(usuarios) {
    localStorage.setItem('cd_usuarios', JSON.stringify(usuarios));
}

/**
 * Obtiene la sesión del usuario que está actualmente activo (logueado).
 * Si nadie ha iniciado sesión, devuelve nulo.
 */
export function obtenerSesionActiva() {
    return JSON.parse(sessionStorage.getItem('cd_sesion_activa'));
}

/**
 * Guarda los datos del usuario que acaba de iniciar sesión.
 */
export function establecerSesionActiva(usuario) {
    sessionStorage.setItem('cd_sesion_activa', JSON.stringify(usuario));
}

/**
 * Borra la sesión activa actual (cierra la sesión).
 */
export function borrarSesionActiva() {
    sessionStorage.removeItem('cd_sesion_activa');
}

/**
 * Obtiene la lista de productos almacenados localmente.
 */
export function obtenerProductosLocales() {
    return JSON.parse(localStorage.getItem('cd_productos')) || [];
}

/**
 * Guarda o actualiza la lista de productos en el almacenamiento local.
 */
export function guardarProductosLocales(productos) {
    localStorage.setItem('cd_productos', JSON.stringify(productos));
}

/**
 * Obtiene el historial de pedidos / órdenes almacenadas.
 */
export function obtenerPedidosLocales() {
    return JSON.parse(localStorage.getItem('cd_pedidos')) || [];
}

/**
 * Guarda o actualiza la lista de pedidos en el almacenamiento local.
 */
export function guardarPedidosLocales(pedidos) {
    localStorage.setItem('cd_pedidos', JSON.stringify(pedidos));
}

/**
 * Función asíncrona para obtener los productos iniciales desde una API falsa (FakeStoreAPI).
 * Traduce las propiedades del inglés al español para que todo nuestro sistema use español.
 * Si ya existen productos guardados localmente, no hace la petición de nuevo.
 */
export async function poblarDatosCatalogo() {
    if (obtenerProductosLocales().length > 0) return;

    try {
        // Hacemos la petición a la API externa
        const respuesta = await fetch('https://fakestoreapi.com/products?limit=12');
        const productosIngles = await respuesta.json();
        
        // Mapeamos (traducimos) cada propiedad del producto al español
        const productosEspanol = productosIngles.map(p => ({
            id: p.id,
            titulo: p.title,
            precio: p.price,
            categoria: p.category,
            imagen: p.image,
            cantidadVentas: Math.floor(Math.random() * 500), // Dato simulado para las métricas
            resenas: [] // Lista vacía para que los usuarios puedan dejar sus comentarios
        }));

        // Guardamos los productos ya traducidos en el almacenamiento local
        guardarProductosLocales(productosEspanol);
    } catch (error) {
        // En caso de que no haya internet la primera vez que se entra, se mostrará este error
        console.error("Error cargando el catálogo inicial:", error);
    }
}
