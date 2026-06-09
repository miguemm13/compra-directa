import { poblarDatosCatalogo } from './storage.js';
import { inicializarTema, alternarTema, monitorizarRed, navegarA, alternarTarjetaAutenticacion, alternarModalCarrito, alternarModalPago } from './ui.js';
import { verificarSesion, manejarClicMenuUsuario, cerrarSesion, inicializarEventosAuth } from './auth.js';
import { renderizarProductosInicio, inicializarEventosCatalogo, abrirDetalleProducto } from './catalog.js';
import { agregarAlCarrito, restarDelCarrito, clonarArticuloCarrito, eliminarDelCarrito, vaciarCarrito, abrirPago, actualizarInterfazCarrito, inicializarEventosCarrito } from './cart.js';
import { cambiarPestanaAdmin, cargarParaEditar, eliminarProducto, reiniciarFormularioCrud, actualizarEstadoPedido, inicializarEventosAdmin } from './admin.js';

// Exponer funciones globales para los eventos inline ('onclick', 'onsubmit') del HTML
window.cd = {
    navegarA,
    alternarTema,
    manejarClicMenuUsuario,
    alternarTarjetaAutenticacion,
    cerrarSesion,
    alternarModalCarrito,
    alternarModalPago,
    agregarAlCarrito,
    restarDelCarrito,
    clonarArticuloCarrito,
    eliminarDelCarrito,
    vaciarCarrito,
    abrirPago,
    cambiarPestanaAdmin,
    cargarParaEditar,
    eliminarProducto,
    reiniciarFormularioCrud,
    actualizarEstadoPedido,
    abrirDetalleProducto // Nueva exposición requerida por catalog.js
};

// Registro del Service Worker para el modo offline (PWA)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => { 
        navigator.serviceWorker.register('./sw.js').catch(e => console.log(e)); 
    });
}

// Inicialización Automática al cargar el script
(async () => {
    // 1. Carga tema y sesión
    inicializarTema();
    verificarSesion();
    
    // 2. Intenta cargar los datos de la FakeStoreAPI traducidos
    await poblarDatosCatalogo();
    
    // 3. Renderiza UI inicial
    actualizarInterfazCarrito();
    renderizarProductosInicio();
    
    // 4. Activa el monitor de internet en tiempo real
    window.addEventListener('online', monitorizarRed);
    window.addEventListener('offline', monitorizarRed);
    monitorizarRed(); // Ejecución inicial
    
    // 5. Encender escuchadores de eventos de todos los módulos
    inicializarEventosAuth();
    inicializarEventosCatalogo();
    inicializarEventosCarrito();
    inicializarEventosAdmin();
})();
