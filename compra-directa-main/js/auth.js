import { obtenerUsuariosLocales, guardarUsuariosLocales, obtenerSesionActiva, establecerSesionActiva, borrarSesionActiva } from './storage.js';
import { navegarA, alternarTarjetaAutenticacion } from './ui.js';

/**
 * Revisa si hay una sesión activa y actualiza los botones de la interfaz
 * dependiendo de si el usuario es "administrador" o "cliente".
 */
export function verificarSesion() {
    const sesion = obtenerSesionActiva();
    const btnUsuario = document.getElementById('btn-usuario');
    const enlaceAdmin = document.getElementById('enlace-nav-admin');

    if (sesion) {
        // Muestra el primer nombre del usuario en el botón de perfil
        btnUsuario.textContent = `👤 ${sesion.nombre.split(' ')[0]}`;
        // Si el usuario es administrador, muestra el enlace al panel de administración
        enlaceAdmin.classList.toggle('hidden', sesion.rol !== 'admin');
    } else {
        // Si no hay sesión, restaura el botón al estado por defecto
        btnUsuario.textContent = "Iniciar Sesión";
        enlaceAdmin.classList.add('hidden');
    }
}

/**
 * Decide qué hacer cuando se hace clic en el botón de usuario superior.
 * Si está logueado, lo lleva a su perfil. Si no, a la vista de ingreso.
 */
export function manejarClicMenuUsuario() {
    const s = obtenerSesionActiva();
    if (s) {
        // Pre-carga los datos del usuario en el formulario del perfil
        document.getElementById('perfil-nombre').value = s.nombre;
        document.getElementById('perfil-avatar').value = s.avatar;
        document.getElementById('perfil-direccion').value = s.direccion;
        navegarA('perfil');
    } else {
        alternarTarjetaAutenticacion('login');
        navegarA('autenticacion');
    }
}

/**
 * Cierra la sesión activa y resta el contador de usuarios activos en la plataforma.
 */
export function cerrarSesion() {
    borrarSesionActiva();
    // Reduce el contador global simulado de usuarios en línea
    let activos = parseInt(localStorage.getItem('cd_contador_activos')) || 1;
    localStorage.setItem('cd_contador_activos', Math.max(0, activos - 1).toString());
    verificarSesion();
    navegarA('inicio');
}

/**
 * Inicializa todos los eventos de los formularios de registro, login, etc.
 */
export function inicializarEventosAuth() {
    
    // Formulario de Registro
    document.getElementById('form-registro').addEventListener('submit', function(e) {
        e.preventDefault();
        const nombre = document.getElementById('reg-nombre').value;
        const email = document.getElementById('reg-email').value.trim();
        const contrasena = document.getElementById('reg-contrasena').value;
        const contrasenaConf = document.getElementById('reg-contrasena-conf').value;
        const preguntaSeg = document.getElementById('reg-preg-seg').value;
        const respuestaSeg = document.getElementById('reg-resp-seg').value.trim();
        const rol = document.getElementById('reg-rol').value;

        // Validación 1: Verificar que ambas contraseñas escritas coincidan
        if (contrasena !== contrasenaConf) return alert('Las contraseñas no coinciden.');

        let usuarios = obtenerUsuariosLocales();
        
        // Validación 2: El correo no debe existir previamente
        if (usuarios.find(u => u.email === email)) return alert('Este correo ya está registrado.');

        // Guardar al nuevo usuario con datos básicos por defecto
        usuarios.push({ 
            nombre, 
            email, 
            contrasena, 
            rol, 
            preguntaSeg, 
            respuestaSeg, 
            avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100', 
            direccion: 'Dirección no especificada' 
        });
        
        guardarUsuariosLocales(usuarios);
        alert('Cuenta creada exitosamente. Procede a iniciar sesión.');
        alternarTarjetaAutenticacion('login');
    });

    // Formulario de Inicio de Sesión
    document.getElementById('form-login').addEventListener('submit', function(e) {
        e.preventDefault();
        const email = document.getElementById('login-email').value.trim();
        const contrasena = document.getElementById('login-contrasena').value;

        // Busca el usuario que coincida exactamente con correo y contraseña
        const usuario = obtenerUsuariosLocales().find(u => u.email === email && u.contrasena === contrasena);
        if (!usuario) return alert('Credenciales incorrectas.');

        establecerSesionActiva(usuario);
        
        // Incrementa simulando un usuario activo más para las métricas del admin
        let activos = parseInt(localStorage.getItem('cd_contador_activos')) || 0;
        localStorage.setItem('cd_contador_activos', (activos + 1).toString());

        verificarSesion();
        navegarA('inicio');
    });

    // Formulario de Recuperación de Contraseña
    document.getElementById('form-recuperar').addEventListener('submit', function(e) {
        e.preventDefault();
        const email = document.getElementById('recuperar-email').value.trim();
        const preguntaSeg = document.getElementById('recuperar-preg-seg').value;
        const respuestaSeg = document.getElementById('recuperar-resp-seg').value.trim();
        const nuevaContrasena = document.getElementById('recuperar-nueva-contrasena').value;
        const nuevaContrasenaConf = document.getElementById('recuperar-nueva-contrasena-conf').value;

        let usuarios = obtenerUsuariosLocales();
        const usuario = usuarios.find(u => u.email === email);
        if (!usuario) return alert('El correo no se encuentra registrado.');

        // Se valida que la pregunta de seguridad sea exactamente la misma
        if (usuario.preguntaSeg && (usuario.preguntaSeg !== preguntaSeg || usuario.respuestaSeg.toLowerCase() !== respuestaSeg.toLowerCase())) {
            return alert('Pregunta o respuesta de seguridad incorrecta.');
        }

        if (nuevaContrasena !== nuevaContrasenaConf) {
            return alert('Las contraseñas nuevas no coinciden.');
        }

        // Actualizamos la contraseña y guardamos
        usuario.contrasena = nuevaContrasena;
        guardarUsuariosLocales(usuarios);
        alert('Contraseña restablecida exitosamente.');
        alternarTarjetaAutenticacion('login');
    });

    // Formulario de Edición de Perfil
    document.getElementById('form-perfil').addEventListener('submit', function(e) {
        e.preventDefault();
        const sesion = obtenerSesionActiva();
        let usuarios = obtenerUsuariosLocales();
        const usuario = usuarios.find(u => u.email === sesion.email);

        if (usuario) {
            // Se actualizan los datos del usuario en la base de datos local
            usuario.nombre = document.getElementById('perfil-nombre').value;
            usuario.avatar = document.getElementById('perfil-avatar').value;
            usuario.direccion = document.getElementById('perfil-direccion').value;
            guardarUsuariosLocales(usuarios);
            establecerSesionActiva(usuario); // Refrescamos la sesión
            verificarSesion();
            alert('Datos de perfil actualizados.');
        }
    });
}
