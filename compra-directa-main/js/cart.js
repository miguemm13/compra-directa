import { obtenerProductosLocales, guardarProductosLocales, obtenerPedidosLocales, guardarPedidosLocales, obtenerSesionActiva } from './storage.js';
import { alternarModalPago, alternarModalCarrito } from './ui.js';
import { renderizarProductosInicio } from './catalog.js';

// Cargamos el carrito desde el almacenamiento si existe, o empezamos con un arreglo vacío
let carrito = JSON.parse(localStorage.getItem('cd_carrito')) || [];

/**
 * Agrega un producto al carrito. Si ya está, suma 1 a su cantidad.
 */
export function agregarAlCarrito(id) {
    const producto = obtenerProductosLocales().find(p => p.id === id);
    if (!producto) return;

    const articulo = carrito.find(i => i.id === id);
    if (articulo) articulo.cantidad++;
    else carrito.push({ ...producto, cantidad: 1 });
    
    actualizarInterfazCarrito();
}

/**
 * Resta 1 a la cantidad del producto en el carrito. Si llega a 0, lo elimina.
 */
export function restarDelCarrito(id) {
    const articulo = carrito.find(i => i.id === id);
    if (!articulo) return;
    
    articulo.cantidad--;
    if (articulo.cantidad <= 0) eliminarDelCarrito(id);
    else actualizarInterfazCarrito();
}

/**
 * Clona (duplica) la cantidad exacta que hay de un producto específico en el carrito.
 */
export function clonarArticuloCarrito(id) {
    const articulo = carrito.find(i => i.id === id);
    if (articulo) articulo.cantidad *= 2;
    actualizarInterfazCarrito();
}

/**
 * Elimina por completo un producto del carrito sin importar su cantidad.
 */
export function eliminarDelCarrito(id) {
    carrito = carrito.filter(i => i.id !== id);
    actualizarInterfazCarrito();
}

/**
 * Vacía todo el carrito de compras.
 */
export function vaciarCarrito() { 
    carrito = []; 
    actualizarInterfazCarrito(); 
}

/**
 * Recalcula los totales, guarda el carrito en LocalStorage y actualiza el HTML.
 */
export function actualizarInterfazCarrito() {
    localStorage.setItem('cd_carrito', JSON.stringify(carrito));
    
    // Suma el precio * cantidad de cada artículo
    const total = carrito.reduce((acumulado, i) => acumulado + (i.precio * i.cantidad), 0);
    
    // Suma el total de artículos (las insignias pequeñas)
    document.getElementById('contador-carrito').textContent = carrito.reduce((acumulado, i) => acumulado + i.cantidad, 0);
    document.getElementById('subtotal-carrito').textContent = `$${total.toFixed(2)}`;
    document.getElementById('total-carrito').textContent = `$${total.toFixed(2)}`;

    const contenedor = document.getElementById('articulos-carrito');
    if (!contenedor) return;

    if (carrito.length === 0) {
        contenedor.innerHTML = `<p class="text-center text-slate-400 text-sm py-10 italic">Tu carrito está vacío.</p>`;
        return;
    }

    // Pinta cada artículo del carrito con sus botones de sumar, restar, clonar y eliminar
    contenedor.innerHTML = carrito.map(i => `
        <div class="flex items-center gap-4 py-3 border-b border-slate-100 dark:border-darkBorder last:border-0">
            <div class="w-12 h-12 flex items-center justify-center shrink-0">
                <img src="${i.imagen}" class="max-h-full max-w-full object-contain">
            </div>
            <div class="flex-grow min-w-0">
                <h5 class="font-medium text-sm truncate text-slate-900 dark:text-slate-100">${i.titulo}</h5>
                <p class="text-[10px] text-slate-500 mb-1">$${i.precio.toFixed(2)} x ${i.cantidad}</p>
                <div class="flex gap-2">
                    <button onclick="window.cd.restarDelCarrito(${i.id})" class="text-slate-400 hover:text-slate-800 dark:hover:text-white transition-colors cursor-pointer text-xs font-bold px-1">-</button>
                    <button onclick="window.cd.agregarAlCarrito(${i.id})" class="text-slate-400 hover:text-slate-800 dark:hover:text-white transition-colors cursor-pointer text-xs font-bold px-1">+</button>
                    <button onclick="window.cd.clonarArticuloCarrito(${i.id})" class="text-primary hover:text-primaryHover transition-colors cursor-pointer text-[10px] uppercase font-bold tracking-wider px-1">Clonar</button>
                    <button onclick="window.cd.eliminarDelCarrito(${i.id})" class="text-red-500 hover:text-red-600 transition-colors cursor-pointer text-xs font-bold px-1">×</button>
                </div>
            </div>
            <span class="font-semibold text-sm text-slate-900 dark:text-slate-100 shrink-0">$${(i.precio * i.cantidad).toFixed(2)}</span>
        </div>
    `).join('');
}

/**
 * Abre el modal de pago simulado si el carrito no está vacío.
 */
export function abrirPago() {
    if (carrito.length === 0) return alert("El carrito está vacío.");
    alternarModalCarrito(false);
    alternarModalPago(true);
}

/**
 * Inicializa los eventos del formulario de pago y la sincronización cuando vuelve el internet.
 */
export function inicializarEventosCarrito() {
    document.getElementById('form-pago').addEventListener('submit', function(e) {
        e.preventDefault();
        const sesion = obtenerSesionActiva();
        
        // Se crea el objeto del pedido
        const pedido = {
            id: 'ORD-' + Math.floor(Math.random() * 90000 + 10000), // Número de orden aleatorio
            cliente: sesion ? sesion.nombre : "Invitado",
            total: carrito.reduce((acumulado, i) => acumulado + (i.precio * i.cantidad), 0),
            fecha: new Date().toLocaleDateString(),
            estado: 'Pendiente'
        };

        // Incrementa la métrica de ventas de los productos que se compraron
        let productos = obtenerProductosLocales();
        carrito.forEach(articulo => {
            const indice = productos.findIndex(p => p.id === articulo.id);
            if (indice !== -1) productos[indice].cantidadVentas += articulo.cantidad;
        });
        guardarProductosLocales(productos);

        // Si hay internet, se guarda directamente en la base de pedidos local
        if (navigator.onLine) {
            const pedidos = obtenerPedidosLocales();
            pedidos.push(pedido);
            guardarPedidosLocales(pedidos);
            alert(`¡Pago Exitoso! Orden registrada: ${pedido.id}`);
        } else {
            // Si no hay internet, se va a la "cola offline"
            const colaOffline = JSON.parse(localStorage.getItem('cd_cola_offline')) || [];
            colaOffline.push(pedido);
            localStorage.setItem('cd_cola_offline', JSON.stringify(colaOffline));
            alert(`Modo Offline: La orden ${pedido.id} se ha guardado en cola y se procesará al recuperar conexión.`);
        }

        vaciarCarrito();
        alternarModalPago(false);
        renderizarProductosInicio(); // Refresca el inicio por si cambió el top ventas
    });

    // Escuchador global: Sincronización offline en cuanto el navegador detecta conexión
    window.addEventListener('online', () => {
        const colaOffline = JSON.parse(localStorage.getItem('cd_cola_offline')) || [];
        if (colaOffline.length > 0) {
            const pedidos = obtenerPedidosLocales();
            // Pasa todos los de la cola a la lista oficial
            colaOffline.forEach(pedido => pedidos.push(pedido));
            guardarPedidosLocales(pedidos);
            // Limpia la cola
            localStorage.setItem('cd_cola_offline', JSON.stringify([]));
            alert('🔄 ¡Conexión restaurada! Las órdenes offline se han sincronizado con éxito al servidor local.');
        }
    });
}
