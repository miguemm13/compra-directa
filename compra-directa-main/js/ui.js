/**
 * Muestra una vista principal y oculta todas las demás (comportamiento SPA - Single Page Application).
 * @param {string} idVista - El identificador de la vista a mostrar (ej. 'tienda', 'inicio').
 */
export function navegarA(idVista) {
    // Busca todos los elementos HTML que tengan la clase 'spa-view' y los oculta.
    document.querySelectorAll('.spa-view').forEach(vista => {
        vista.classList.add('hidden');
        vista.classList.remove('block');
    });
    
    // Busca la vista que queremos mostrar y la hace visible.
    const vistaActiva = document.getElementById(`vista-${idVista}`);
    if (vistaActiva) {
        vistaActiva.classList.remove('hidden');
        vistaActiva.classList.add('block');
    }
    
    // Al navegar a cualquier lado, nos aseguramos de subir al inicio de la página
    window.scrollTo(0, 0);
}

/**
 * Inicializa el tema visual (Claro/Oscuro) basándose en las preferencias del sistema del usuario.
 */
export function inicializarTema() {
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        document.documentElement.classList.add('dark');
    }
}

/**
 * Alterna manualmente entre el modo oscuro y el modo claro, agregando o quitando 
 * la clase 'dark' de la etiqueta raíz del HTML.
 */
export function alternarTema() {
    document.documentElement.classList.toggle('dark');
}

/**
 * Monitoriza el estado de la conexión a internet.
 * Muestra alertas visuales si el usuario pierde la conexión, para indicarle que está en "Modo Offline".
 */
export function monitorizarRed() {
    const indicador = document.getElementById('indicador-red');
    const alertaOffline = document.getElementById('alerta-offline');
    
    if (navigator.onLine) {
        indicador.textContent = 'En Línea';
        indicador.className = 'px-2 py-0.5 rounded text-[10px] font-medium border border-green-200 text-green-600 dark:border-green-800/30 dark:text-green-400 bg-green-50 dark:bg-green-900/10';
        alertaOffline.classList.add('hidden');
    } else {
        indicador.textContent = 'Sin Conexión';
        indicador.className = 'px-2 py-0.5 rounded text-[10px] font-medium border border-red-200 text-red-600 dark:border-red-800/30 dark:text-red-400 bg-red-50 dark:bg-red-900/10';
        alertaOffline.classList.remove('hidden');
    }
}

/**
 * Muestra la tarjeta correcta dentro de la vista de Autenticación (Login, Registro, Recuperar contraseña).
 */
export function alternarTarjetaAutenticacion(tarjeta) {
    document.getElementById('tarjeta-login').classList.add('hidden');
    document.getElementById('tarjeta-registro').classList.add('hidden');
    document.getElementById('tarjeta-recuperar').classList.add('hidden');
    
    document.getElementById(`tarjeta-${tarjeta}`).classList.remove('hidden');
}

/**
 * Abre o cierra el panel lateral del carrito de compras.
 * @param {boolean} mostrar - Verdadero si queremos abrir el carrito, Falso para cerrarlo.
 */
export function alternarModalCarrito(mostrar) {
    const modal = document.getElementById('modal-carrito');
    const contenido = modal.querySelector('div');
    if (mostrar) {
        modal.classList.remove('hidden');
        // Pequeño retardo para que la animación se aplique
        setTimeout(() => contenido.classList.add('translate-x-0'), 10);
    } else {
        contenido.classList.remove('translate-x-0');
        setTimeout(() => modal.classList.add('hidden'), 300);
    }
}

/**
 * Abre o cierra la ventana modal de pago (Checkout).
 */
export function alternarModalPago(mostrar) {
    const modal = document.getElementById('modal-pago');
    if (mostrar) modal.classList.remove('hidden');
    else modal.classList.add('hidden');
}
