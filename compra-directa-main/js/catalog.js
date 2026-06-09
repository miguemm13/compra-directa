import { obtenerProductosLocales, guardarProductosLocales, obtenerSesionActiva } from './storage.js';
import { navegarA } from './ui.js';

let productosFiltrados = [];

/**
 * Pinta los productos más vendidos en la página principal (vista de inicio).
 */
export function renderizarProductosInicio() {
    const contenedor = document.getElementById('grid-productos-destacados');
    if (!contenedor) return;

    // Obtiene productos, los ordena por ventas y toma solo los 4 primeros
    const productos = obtenerProductosLocales()
        .sort((a, b) => b.cantidadVentas - a.cantidadVentas)
        .slice(0, 4);

    contenedor.innerHTML = productos.map(p => `
        <div class="group cursor-pointer" onclick="window.cd.abrirDetalleProducto(${p.id})">
            <div class="bg-white dark:bg-darkCard aspect-square mb-4 flex items-center justify-center p-6 border border-slate-100 dark:border-darkBorder group-hover:border-slate-300 dark:group-hover:border-slate-700 transition-colors">
                <img src="${p.imagen}" alt="${p.titulo}" class="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-500">
            </div>
            <h4 class="font-medium text-sm truncate mb-1 text-slate-800 dark:text-slate-200">${p.titulo}</h4>
            <p class="font-light text-slate-500 dark:text-slate-400">$${p.precio.toFixed(2)}</p>
        </div>
    `).join('');
}

/**
 * Pinta todos los productos en la vista del Catálogo (Tienda).
 */
export function renderizarProductosTienda(datos = null) {
    const contenedor = document.getElementById('grid-productos-tienda');
    if (!contenedor) return;

    // Si no se le pasan datos filtrados, muestra todos
    const productos = datos || obtenerProductosLocales();
    
    // Si no hay productos (por ejemplo tras filtrar muy estricto)
    if (productos.length === 0) {
        contenedor.innerHTML = `<div class="col-span-full py-20 text-center text-slate-400 italic">No se encontraron productos.</div>`;
        return;
    }

    contenedor.innerHTML = productos.map(p => `
        <div class="group cursor-pointer" onclick="window.cd.abrirDetalleProducto(${p.id})">
            <div class="bg-white dark:bg-darkCard aspect-square mb-4 flex items-center justify-center p-6 border border-slate-100 dark:border-darkBorder group-hover:border-slate-300 dark:group-hover:border-slate-700 transition-colors">
                <img src="${p.imagen}" alt="${p.titulo}" class="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-500">
            </div>
            <span class="text-[10px] uppercase tracking-widest text-slate-400 block mb-2">${p.categoria}</span>
            <h4 class="font-medium text-sm truncate mb-1 text-slate-800 dark:text-slate-200">${p.titulo}</h4>
            <p class="font-light text-slate-500 dark:text-slate-400">$${p.precio.toFixed(2)}</p>
        </div>
    `).join('');
}

/**
 * Carga las opciones del select de categorías basándose en los productos existentes.
 */
export function cargarCategoriasSelect() {
    const select = document.getElementById('filtro-categoria');
    if (!select) return;
    const categorias = [...new Set(obtenerProductosLocales().map(p => p.categoria))];
    select.innerHTML = '<option value="">Todas las Categorías</option>' + 
        categorias.map(c => `<option value="${c}">${c}</option>`).join('');
}

/**
 * Aplica filtros de texto (búsqueda), categoría y precio sobre el catálogo.
 */
export function filtrarProductos() {
    const texto = document.getElementById('input-busqueda').value.toLowerCase();
    const categoria = document.getElementById('filtro-categoria').value;
    const precioMax = parseFloat(document.getElementById('filtro-precio').value) || Infinity;

    productosFiltrados = obtenerProductosLocales().filter(p => {
        const coincideTexto = p.titulo.toLowerCase().includes(texto);
        const coincideCategoria = categoria === "" || p.categoria === categoria;
        const coincidePrecio = p.precio <= precioMax;
        return coincideTexto && coincideCategoria && coincidePrecio;
    });

    renderizarProductosTienda(productosFiltrados);
}

/**
 * Inicializa todos los eventos relacionados al catálogo (filtrado en tiempo real y formulario de reseñas).
 */
export function inicializarEventosCatalogo() {
    // Escucha cambios en los filtros para refrescar el catálogo instantáneamente
    ['input-busqueda', 'filtro-categoria', 'filtro-precio'].forEach(id => {
        const el = document.getElementById(id);
        if(el) el.addEventListener('input', filtrarProductos);
    });

    cargarCategoriasSelect();
    renderizarProductosTienda();

    // Evento para guardar una nueva reseña en un producto
    document.getElementById('form-resena').addEventListener('submit', function(e) {
        e.preventDefault();
        const sesion = obtenerSesionActiva();
        if (!sesion) {
            alert('Debes iniciar sesión para dejar una reseña.');
            return;
        }

        const id = parseInt(this.dataset.productoId);
        const estrellas = parseInt(document.getElementById('resena-estrellas').value);
        const comentario = document.getElementById('resena-comentario').value;

        let productos = obtenerProductosLocales();
        const indice = productos.findIndex(p => p.id === id);
        
        if (indice !== -1) {
            // Aseguramos que exista el arreglo de reseñas y añadimos la nueva
            if(!productos[indice].resenas) productos[indice].resenas = [];
            productos[indice].resenas.push({
                usuario: sesion.nombre,
                estrellas,
                comentario,
                fecha: new Date().toLocaleDateString()
            });
            guardarProductosLocales(productos);
            
            // Limpia el formulario y vuelve a renderizar el detalle del producto para ver la reseña
            this.reset();
            abrirDetalleProducto(id);
        }
    });
}

/**
 * Genera el HTML de las estrellas amarillas para la calificación visual.
 */
function renderizarEstrellasVisuales(estrellas) {
    let html = '';
    for(let i = 1; i <= 5; i++) {
        html += `<span class="text-lg ${i <= estrellas ? 'text-yellow-400' : 'text-slate-200 dark:text-slate-800'}">★</span>`;
    }
    return html;
}

/**
 * Abre la vista completa de detalles de un producto y carga sus reseñas.
 * @param {number} id - El ID del producto a cargar.
 */
export function abrirDetalleProducto(id) {
    const producto = obtenerProductosLocales().find(p => p.id === id);
    if (!producto) return;

    // Pintar los detalles básicos
    document.getElementById('detalle-img').src = producto.imagen;
    document.getElementById('detalle-categoria').textContent = producto.categoria;
    document.getElementById('detalle-titulo').textContent = producto.titulo;
    document.getElementById('detalle-precio').textContent = `$${producto.precio.toFixed(2)}`;
    
    // Configura el botón de agregar al carrito para llamar a la función con el id exacto
    document.getElementById('btn-detalle-agregar').onclick = () => window.cd.agregarAlCarrito(producto.id);
    document.getElementById('form-resena').dataset.productoId = producto.id;

    // Pinta las reseñas existentes
    const resenasHtml = document.getElementById('lista-resenas');
    const promedioContainer = document.getElementById('promedio-estrellas-detalle');

    if (!producto.resenas || producto.resenas.length === 0) {
        resenasHtml.innerHTML = '<p class="text-sm text-slate-500 italic">No hay reseñas para este producto aún. ¡Sé el primero!</p>';
        promedioContainer.innerHTML = '';
    } else {
        // Calcula y muestra el promedio
        const promedio = Math.round(producto.resenas.reduce((acc, r) => acc + r.estrellas, 0) / producto.resenas.length);
        promedioContainer.innerHTML = renderizarEstrellasVisuales(promedio) + `<span class="ml-2 text-xs text-slate-400">(${producto.resenas.length} reseñas)</span>`;
        
        // Dibuja cada comentario
        resenasHtml.innerHTML = producto.resenas.map(r => `
            <div class="pb-6 border-b border-slate-100 dark:border-darkBorder last:border-0 last:pb-0">
                <div class="flex items-center justify-between mb-2">
                    <span class="font-medium text-sm text-slate-800 dark:text-slate-200">${r.usuario}</span>
                    <span class="text-xs text-slate-400">${r.fecha}</span>
                </div>
                <div class="mb-2">${renderizarEstrellasVisuales(r.estrellas)}</div>
                <p class="text-sm text-slate-500 dark:text-slate-400 leading-relaxed font-light">${r.comentario}</p>
            </div>
        `).join('');
    }

    navegarA('detalle-producto');
}
