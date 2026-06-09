import { getLocalUsers, saveLocalUsers, getActiveSession, setActiveSession, clearActiveSession } from './storage.js';
import { navigateTo, toggleAuthCard } from './ui.js';

export function checkSession() {
    const session = getActiveSession();
    const btn = document.getElementById('user-btn');
    const adminLink = document.getElementById('nav-admin-link');

    if (session) {
        btn.textContent = `👤 ${session.name.split(' ')[0]}`;
        adminLink.classList.toggle('hidden', session.role !== 'admin');
    } else {
        btn.textContent = "Iniciar Sesión";
        adminLink.classList.add('hidden');
    }
}

export function handleUserMenuClick() {
    const s = getActiveSession();
    if (s) {
        document.getElementById('prof-name').value = s.name;
        document.getElementById('prof-avatar').value = s.avatar;
        document.getElementById('prof-address').value = s.address;
        navigateTo('profile');
    } else {
        toggleAuthCard('login');
        navigateTo('auth');
    }
}

export function logout() {
    clearActiveSession();
    let act = parseInt(localStorage.getItem('cd_active_counter')) || 1;
    localStorage.setItem('cd_active_counter', Math.max(0, act - 1).toString());
    checkSession();
    navigateTo('landing');
}

export function initAuthEvents() {
    document.getElementById('register-form').addEventListener('submit', function(e) {
        e.preventDefault();
        const name = document.getElementById('reg-name').value;
        const email = document.getElementById('reg-email').value.trim();
        const password = document.getElementById('reg-password').value;
        const passwordConf = document.getElementById('reg-password-conf').value;
        const secQ = document.getElementById('reg-sec-q').value;
        const secA = document.getElementById('reg-sec-a').value.trim();
        const role = document.getElementById('reg-role').value;

        if (password !== passwordConf) return alert('Las contraseñas no coinciden.');

        let users = getLocalUsers();
        if (users.find(u => u.email === email)) return alert('Este correo ya está registrado.');

        users.push({ name, email, password, role, secQ, secA, avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100', address: 'Dirección no especificada' });
        saveLocalUsers(users);
        alert('Cuenta creada exitosamente. Procede a iniciar sesión.');
        toggleAuthCard('login');
    });

    document.getElementById('login-form').addEventListener('submit', function(e) {
        e.preventDefault();
        const email = document.getElementById('login-email').value.trim();
        const password = document.getElementById('login-password').value;

        const user = getLocalUsers().find(u => u.email === email && u.password === password);
        if (!user) return alert('Credenciales incorrectas.');

        setActiveSession(user);
        let act = parseInt(localStorage.getItem('cd_active_counter')) || 0;
        localStorage.setItem('cd_active_counter', (act + 1).toString());

        checkSession();
        navigateTo('landing');
    });

    document.getElementById('recover-form').addEventListener('submit', function(e) {
        e.preventDefault();
        const email = document.getElementById('recover-email').value.trim();
        const secQ = document.getElementById('recover-sec-q').value;
        const secA = document.getElementById('recover-sec-a').value.trim();
        const newPassword = document.getElementById('recover-new-password').value;
        const newPasswordConf = document.getElementById('recover-new-password-conf').value;

        let users = getLocalUsers();
        const user = users.find(u => u.email === email);
        if (!user) return alert('El correo no se encuentra registrado.');

        // For backward compatibility if users were created without security question
        if (user.secQ && (user.secQ !== secQ || user.secA.toLowerCase() !== secA.toLowerCase())) {
            return alert('Pregunta o respuesta de seguridad incorrecta.');
        }

        if (newPassword !== newPasswordConf) {
            return alert('Las contraseñas nuevas no coinciden.');
        }

        user.password = newPassword;
        saveLocalUsers(users);
        alert('Contraseña restablecida exitosamente.');
        toggleAuthCard('login');
    });

    document.getElementById('profile-form').addEventListener('submit', function(e) {
        e.preventDefault();
        const session = getActiveSession();
        let users = getLocalUsers();
        const user = users.find(u => u.email === session.email);

        if (user) {
            user.name = document.getElementById('prof-name').value;
            user.avatar = document.getElementById('prof-avatar').value;
            user.address = document.getElementById('prof-address').value;
            saveLocalUsers(users);
            setActiveSession(user);
            checkSession();
            alert('Datos de perfil actualizados.');
        }
    });
}
