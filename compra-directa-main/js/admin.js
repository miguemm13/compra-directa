import { obtenerPedidosLocales, obtenerProductosLocales, obtenerUsuariosLocales, guardarPedidosLocales, guardarProductosLocales } from './storage.js';

/**
 * Cambia la pestaña activa dentro del panel de administración.
 * @param {string} idPestana - 'dashboard', 'crud' o 'ventas'.
 */
export function cambiarPestanaAdmin(idPestana) {
    // Ocultar todas las pestañas primero
    document.querySelectorAll('.admin-tab').forEach(t => t.classList.add('hidden'));
    document.getElementById(`admin-tab-${idPestana}`).classList.remove('hidden');
    
    // Actualizar los estilos de los botones del menú de pestañas
    document.querySelectorAll('[id^="btn-pestana-"]').forEach(btn => {
        btn.classList.remove('border-primary', 'text-primary');
        btn.classList.add('text-slate-400');
    });
    
    const btnActivo = document.getElementById(`btn-pestana-${idPestana}`);
    if(btnActivo) {
        btnActivo.classList.add('border-primary', 'text-primary');
        btnActivo.classList.remove('text-slate-400');
    }
    
    // Si entramos a cierta pestaña, mandar a renderizar su contenido
    if (idPestana === 'crud') renderizarTablaAdmin();
    if (idPestana === 'ventas') renderizarVentasAdmin();
    if (idPestana === 'dashboard') {
        const pedidos = obtenerPedidosLocales();
        const productos = obtenerProductosLocales();

        // Total de ingresos (suma total de todos los pedidos históricos)
        document.getElementById('metrica-ingresos').textContent = `$${pedidos.reduce((acumulado, p) => acumulado + p.total, 0).toFixed(2)}`;
        
        // Cantidad de usuarios en la plataforma
        document.getElementById('metrica-usuarios-reg').textContent = obtenerUsuariosLocales().length;
        document.getElementById('metrica-usuarios-act').textContent = localStorage.getItem('cd_contador_activos') || '0';

        // Top 3 productos más vendidos
        const topTres = [...productos].sort((a,b) => b.cantidadVentas - a.cantidadVentas).slice(0,3);
        document.getElementById('lista-top-productos').innerHTML = topTres.map((p, indice) => `
            <div class="flex justify-between items-center py-3 border-b border-slate-100 dark:border-darkBorder last:border-0 text-xs">
                <span class="font-medium text-slate-800 dark:text-slate-200">${indice+1}. ${p.titulo}</span>
                <span class="text-primary font-semibold tracking-wider">${p.cantidadVentas} ventas</span>
            </div>
        `).join('');
    }
}

/**
 * Renderiza la tabla del CRUD (Catálogo gestionado por el admin).
 */
export function renderizarTablaAdmin() {
    const tbody = document.getElementById('cuerpo-tabla-admin');
    if (!tbody) return;
    
    // Construye cada fila de la tabla para todos los productos
    tbody.innerHTML = obtenerProductosLocales().map(p => `
        <tr class="hover:bg-slate-50 dark:hover:bg-darkHover transition-colors border-b border-slate-100 dark:border-darkBorder">
            <td class="p-3"><img src="${p.imagen}" class="w-8 h-8 object-contain"></td>
            <td class="p-3 truncate max-w-[140px] text-slate-800 dark:text-slate-200 font-medium">${p.titulo}</td>
            <td class="p-3 font-semibold text-primary">$${p.precio.toFixed(2)}</td>
            <td class="p-3 text-right space-x-3">
                <button onclick="window.cd.cargarParaEditar(${p.id})" class="text-slate-400 hover:text-primary transition-colors cursor-pointer text-xs font-semibold uppercase tracking-wider">Editar</button>
                <button onclick="window.cd.eliminarProducto(${p.id})" class="text-slate-400 hover:text-red-500 transition-colors cursor-pointer text-xs font-semibold uppercase tracking-wider">Borrar</button>
            </td>
        </tr>
    `).join('');
}

/**
 * Renderiza la tabla de historial de ventas en el panel Admin.
 */
export function renderizarVentasAdmin() {
    const tbody = document.getElementById('cuerpo-ventas-admin');
    if (!tbody) return;
    const pedidos = obtenerPedidosLocales();

    if (pedidos.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="text-center text-slate-400 text-sm py-8 italic">No hay ventas registradas.</td></tr>`;
        return;
    }

    // El Select nos permite actualizar el estado en tiempo real (Pendiente, Enviado, Entregado)
    tbody.innerHTML = pedidos.map((p, indice) => `
        <tr class="hover:bg-slate-50 dark:hover:bg-darkHover transition-colors border-b border-slate-100 dark:border-darkBorder">
            <td class="p-3 font-mono text-xs text-slate-500">${p.id}</td>
            <td class="p-3 text-sm text-slate-800 dark:text-slate-200 font-medium">${p.cliente}</td>
            <td class="p-3 font-semibold text-primary text-sm">$${p.total.toFixed(2)}</td>
            <td class="p-3 text-slate-400 text-xs">${p.fecha}</td>
            <td class="p-3 text-right">
                <select onchange="window.cd.actualizarEstadoPedido(${indice}, this.value)" class="bg-transparent border border-slate-200 dark:border-darkBorder rounded-none p-1.5 text-xs text-slate-800 dark:text-slate-200 outline-none focus:border-primary cursor-pointer">
                    <option value="Pendiente" ${p.estado === 'Pendiente' ? 'selected' : ''}>Pendiente</option>
                    <option value="Enviado" ${p.estado === 'Enviado' ? 'selected' : ''}>Enviado</option>
                    <option value="Entregado" ${p.estado === 'Entregado' ? 'selected' : ''}>Entregado</option>
                </select>
            </td>
        </tr>
    `).join('');
}

/**
 * Actualiza en LocalStorage el estado del envío de un pedido específico.
 */
export function actualizarEstadoPedido(indice, nuevoEstado) {
    let pedidos = obtenerPedidosLocales();
    pedidos[indice].estado = nuevoEstado;
    guardarPedidosLocales(pedidos);
}

/**
 * Carga los datos de un producto existente en el formulario para editarlo.
 */
export function cargarParaEditar(id) {
    const p = obtenerProductosLocales().find(prod => prod.id === id);
    if (!p) return;
    document.getElementById('crud-id').value = p.id;
    document.getElementById('crud-titulo').value = p.titulo;
    document.getElementById('crud-precio').value = p.precio;
    document.getElementById('crud-categoria').value = p.categoria;
    document.getElementById('crud-imagen').value = p.imagen;
    document.getElementById('titulo-formulario-crud').textContent = "Editar Producto";
    document.getElementById('btn-cancelar-crud').classList.remove('hidden');
}

/**
 * Elimina permanentemente un producto de la base local tras confirmación.
 */
export function eliminarProducto(id) {
    if (confirm('¿Seguro que deseas eliminar este producto?')) {
        const filtrados = obtenerProductosLocales().filter(p => p.id !== id);
        guardarProductosLocales(filtrados);
        renderizarTablaAdmin();
    }
}

/**
 * Limpia todos los campos del formulario de productos.
 */
export function reiniciarFormularioCrud() {
    document.getElementById('formulario-producto-admin').reset();
    document.getElementById('crud-id').value = '';
    document.getElementById('titulo-formulario-crud').textContent = "Añadir Producto";
    document.getElementById('btn-cancelar-crud').classList.add('hidden');
}

/**
 * Inicializa el evento principal del formulario para CREAR o ACTUALIZAR un producto.
 */
export function inicializarEventosAdmin() {
    document.getElementById('formulario-producto-admin').addEventListener('submit', function(e) {
        e.preventDefault();
        
        // Obtener valores
        const id = document.getElementById('crud-id').value;
        const titulo = document.getElementById('crud-titulo').value;
        const precio = parseFloat(document.getElementById('crud-precio').value);
        const categoria = document.getElementById('crud-categoria').value;
        const imagen = document.getElementById('crud-imagen').value;

        let productos = obtenerProductosLocales();

        // Lógica: Si hay ID es una edición, sino es una creación nueva
        if (id) {
            const indice = productos.findIndex(p => p.id === parseInt(id));
            if (indice !== -1) productos[indice] = { ...productos[indice], titulo, precio, categoria, imagen };
        } else {
            // Creamos un ID basado en la marca de tiempo (timestamp)
            productos.push({ id: Date.now(), titulo, precio, categoria, imagen, cantidadVentas: 0, resenas: [] });
        }

        // Guardamos todo y limpiamos la vista
        guardarProductosLocales(productos);
        reiniciarFormularioCrud();
        renderizarTablaAdmin();
    });
}
