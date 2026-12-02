'use strict';

// ==========================================
// MONOCHROME — FULL STACK APPLICATION
// FRONTEND + EXPRESS + POSTGRESQL
// ==========================================

const API_URL = 'http://localhost:3000/api';

let accessToken = null;
let currentUser = null;
let pendingRegistration = null;

const REFRESH_PATH = '/auth/refresh';

// ==========================================
// DOM ELEMENTS
// ==========================================

const pages = [
    'register-page',
    'verification-page',
    'login-page',
    'dashboard-page'
];

const registerForm = document.getElementById('register-form');
const verificationForm = document.getElementById('verification-form');
const loginForm = document.getElementById('login-form');
const profileForm = document.getElementById('profile-form');
const passwordForm = document.getElementById('password-form');

// ==========================================
// PAGE NAVIGATION
// ==========================================

function showPage(pageId) {
    pages.forEach(id => {
        document.getElementById(id).classList.add('hidden');
    });

    document.getElementById(pageId).classList.remove('hidden');

    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });
}

// ==========================================
// NOTIFICATIONS
// ==========================================

function showToast(message) {
    const container = document.getElementById('toast-container');

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;

    container.appendChild(toast);

    setTimeout(() => toast.remove(), 3500);
}

function showMessage(elementId, message, success = false) {
    const element = document.getElementById(elementId);

    if (!element) return;

    element.textContent = message;
    element.style.color = success ? '#77d7a4' : '#ff8296';
}

// ==========================================
// API REQUEST
// ==========================================

async function apiRequest(path, options = {}, retry = true) {
    const headers = {};

    if (options.body) {
        headers['Content-Type'] = 'application/json';
    }

    if (accessToken) {
        headers['Authorization'] = 'Bearer ' + accessToken;
    }

    if (options.headers) {
        Object.assign(headers, options.headers);
    }

    let response;

    try {
        const requestOptions = Object.assign({}, options, {
            headers: headers,
            credentials: 'include'
        });

        response = await fetch(API_URL + path, requestOptions);

    } catch (error) {
        throw new Error(
            'Не удалось подключиться к серверу. Проверь, запущен ли Backend.'
        );
    }

    if (response.status === 401 && retry && path !== REFRESH_PATH) {
        const refreshed = await refreshAccessToken();

        if (refreshed) {
            return apiRequest(path, options, false);
        }
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.message || 'Ошибка сервера');
    }

    return data;
}

// ==========================================
// REFRESH TOKEN
// ==========================================

async function refreshAccessToken() {
    try {
        const response = await fetch(`${API_URL}${REFRESH_PATH}`, {
            method: 'POST',
            credentials: 'include'
        });

        if (!response.ok) {
            accessToken = null;
            return false;
        }

        const data = await response.json();

        accessToken = data.accessToken;

        return Boolean(accessToken);

    } catch (error) {
        accessToken = null;
        return false;
    }
}

// ==========================================
// REGISTRATION
// ==========================================

registerForm.addEventListener('submit', async function(event) {
    event.preventDefault();


const firstName = document.getElementById('firstName').value.trim();
    const lastName = document.getElementById('lastName').value.trim();
    const email = document.getElementById('email').value.trim().toLowerCase();
    const phone = document.getElementById('phone').value.trim();

    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    if (password.length < 6) {
        showMessage('register-message', 'Пароль должен содержать минимум 6 символов.');
        return;
    }

    if (password !== confirmPassword) {
        showMessage('register-message', 'Пароли не совпадают.');
        return;
    }

    const button = registerForm.querySelector('button[type="submit"]');
    button.disabled = true;

    try {
        const data = await apiRequest('/auth/register', {
            method: 'POST',
            body: JSON.stringify({
                firstName,
                lastName,
                email,
                phone,
                password
            })
        }, false);

        pendingRegistration = { email, phone };

        document.getElementById('verification-email').textContent = email;
        document.getElementById('verification-phone').textContent = phone;

        showPage('verification-page');

        showMessage(
            'verification-message',
            'Демо-коды: Email — 123456, SMS — 654321',
            true
        );

        registerForm.reset();

        showToast('Аккаунт успешно создан!');

    } catch (error) {
        showMessage('register-message', error.message);
    } finally {
        button.disabled = false;
    }
});

// ==========================================
// EMAIL AND PHONE VERIFICATION
// ==========================================

verificationForm.addEventListener('submit', async function(event) {
    event.preventDefault();

    if (!pendingRegistration) {
        showMessage(
            'verification-message',
            'Начните регистрацию заново.'
        );
        return;
    }

    const emailCode = document.getElementById('emailCode').value.trim();
    const phoneCode = document.getElementById('phoneCode').value.trim();

    try {
        await apiRequest('/auth/verify', {
            method: 'POST',
            body: JSON.stringify({
                email: pendingRegistration.email,
                emailCode,
                phoneCode
            })
        }, false);

        pendingRegistration = null;

        verificationForm.reset();

        showPage('login-page');

        showMessage(
            'login-message',
            'Контакты подтверждены! Теперь войдите в аккаунт.',
            true
        );

        showToast('Email и телефон подтверждены!');

    } catch (error) {
        showMessage('verification-message', error.message);
    }
});

// ==========================================
// LOGIN
// ==========================================

loginForm.addEventListener('submit', async function(event) {
    event.preventDefault();

    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;

    const button = loginForm.querySelector('button[type="submit"]');
    button.disabled = true;

    try {
        const data = await apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        }, false);

        accessToken = data.accessToken;
        currentUser = data.user;

        loginForm.reset();

        await loadProfile();

        openDashboard();

        showToast('Добро пожаловать в Vice City!');

    } catch (error) {
        showMessage('login-message', error.message);
    } finally {
        button.disabled = false;
    }
});

// ==========================================
// LOAD PROFILE FROM POSTGRESQL
// ==========================================

async function loadProfile() {
    const data = await apiRequest('/users/me');

    currentUser = data.user;

    return currentUser;
}


// ==========================================
// OPEN DASHBOARD
// ==========================================

function openDashboard() {
    if (!currentUser) return;

    const fullName = `${currentUser.firstName} ${currentUser.lastName}`;
    const initial = currentUser.firstName.charAt(0).toUpperCase();

    document.getElementById('dashboard-fullname').textContent = fullName;
    document.getElementById('dashboard-email').textContent = currentUser.email;

    document.getElementById('sidebar-name').textContent = fullName;

    document.getElementById('profile-avatar').textContent = initial;
    document.getElementById('sidebar-avatar').textContent = initial;

    document.getElementById('profileFirstName').value = currentUser.firstName;
    document.getElementById('profileLastName').value = currentUser.lastName;
    document.getElementById('profileEmail').value = currentUser.email;
    document.getElementById('profilePhone').value = currentUser.phone;

    document.getElementById('security-email').textContent = currentUser.email;
    document.getElementById('security-phone').textContent = currentUser.phone;

    updateVerificationStatus();

    showPage('dashboard-page');

    activateTab('profile-tab');
}

// ==========================================
// VERIFICATION STATUS
// ==========================================

function updateVerificationStatus() {
    const emailStatus = document.getElementById('email-status');
    const phoneStatus = document.getElementById('phone-status');

    emailStatus.textContent = currentUser.emailVerified
        ? 'VERIFIED'
        : 'NOT VERIFIED';

    phoneStatus.textContent = currentUser.phoneVerified
        ? 'VERIFIED'
        : 'NOT VERIFIED';

    emailStatus.classList.toggle(
        'verified',
        currentUser.emailVerified
    );

    phoneStatus.classList.toggle(
        'verified',
        currentUser.phoneVerified
    );
}

// ==========================================
// DASHBOARD TABS
// ==========================================

function activateTab(tabId) {
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.add('hidden');
    });

    document.getElementById(tabId).classList.remove('hidden');

    document.querySelectorAll('.nav-button').forEach(button => {
        button.classList.toggle(
            'active',
            button.dataset.tab === tabId
        );
    });
}

document.querySelectorAll('.nav-button').forEach(button => {
    button.addEventListener('click', function() {
        activateTab(this.dataset.tab);
    });
});

// ==========================================
// UPDATE PROFILE
// ==========================================

profileForm.addEventListener('submit', async function(event) {
    event.preventDefault();

    const firstName = document.getElementById('profileFirstName').value.trim();
    const lastName = document.getElementById('profileLastName').value.trim();
    const phone = document.getElementById('profilePhone').value.trim();

    try {
        const data = await apiRequest('/users/me', {
            method: 'PATCH',
            body: JSON.stringify({
                firstName,
                lastName,
                phone
            })
        });

        currentUser = data.user;

        openDashboard();

        showMessage(
            'profile-message',
            'Данные успешно сохранены!',
            true
        );

        showToast('Профиль обновлён!');

    } catch (error) {
        showMessage('profile-message', error.message);
    }
});

// ==========================================
// CHANGE PASSWORD
// ==========================================

passwordForm.addEventListener('submit', async function(event) {
    event.preventDefault();

    const currentPassword =
        document.getElementById('currentPassword').value;

    const newPassword =
        document.getElementById('newPassword').value;

    const repeatPassword =
        document.getElementById('repeatNewPassword').value;


if (newPassword.length < 8) {
        showMessage(
            'security-message',
            'Новый пароль должен содержать минимум 8 символов.'
        );
        return;
    }

    if (newPassword !== repeatPassword) {
        showMessage(
            'security-message',
            'Новые пароли не совпадают.'
        );
        return;
    }

    try {
        await apiRequest('/users/password', {
            method: 'PATCH',
            body: JSON.stringify({
                currentPassword,
                newPassword
            })
        });

        // Backend отозвал все Refresh Token.
        // Очищаем оставшуюся Cookie через logout.
        try {
            await apiRequest('/auth/logout', {
                method: 'POST'
            }, false);
        } catch (error) {
            console.warn('Session cleanup:', error.message);
        }

        accessToken = null;
        currentUser = null;

        passwordForm.reset();

        showPage('login-page');

        showMessage(
            'login-message',
            'Пароль изменён. Войдите с новым паролем.',
            true
        );

        showToast('Пароль успешно изменён!');

    } catch (error) {
        showMessage('security-message', error.message);
    }
});

// ==========================================
// LOGOUT
// ==========================================

async function logout() {
    try {
        await apiRequest('/auth/logout', {
            method: 'POST'
        }, false);
    } catch (error) {
        console.warn('Logout request:', error.message);
    }

    accessToken = null;
    currentUser = null;
    pendingRegistration = null;

    loginForm.reset();
    passwordForm.reset();

    showPage('login-page');

    showToast('Вы вышли из аккаунта.');
}

document.getElementById('logout-button').addEventListener('click', logout);

// ==========================================
// SWITCH AUTH PAGES
// ==========================================

document.getElementById('show-login').addEventListener('click', function() {
    showPage('login-page');
});

document.getElementById('show-register').addEventListener('click', function() {
    showPage('register-page');
});

document.getElementById('back-to-register').addEventListener('click', function() {
    showPage('register-page');
});

// ==========================================
// RESTORE SESSION ON PAGE RELOAD
// ==========================================

async function initializeApplication() {
    const refreshed = await refreshAccessToken();

    if (!refreshed) {
        showPage('register-page');
        return;
    }

    try {
        await loadProfile();
        openDashboard();

        showToast('Сессия восстановлена!');

    } catch (error) {
        accessToken = null;
        currentUser = null;
        showPage('login-page');
    }
}

initializeApplication();

console.log('VICE CITY FULL STACK APPLICATION INITIALIZED');