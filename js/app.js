// ==========================================
// VICE CITY — USER MANAGEMENT SYSTEM
// ==========================================

// Демо-коды подтверждения
const EMAIL_CODE = '123456';
const PHONE_CODE = '654321';

// Ключ хранения пользователя
const STORAGE_KEY = 'viceCityUser';

// Временные данные регистрации
let pendingUser = null;

// Текущий пользователь
let currentUser = null;


// ==========================================
// ELEMENTS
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

    setTimeout(() => {
        toast.remove();
    }, 3500);
}


// ==========================================
// FORM MESSAGES
// ==========================================

function showMessage(elementId, message, success = false) {
    const element = document.getElementById(elementId);

    element.textContent = message;

    element.style.color = success
        ? '#77d7a4'
        : '#ff8296';
}


// ==========================================
// REGISTRATION
// ==========================================

registerForm.addEventListener('submit', function(event) {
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

    const existingUser = localStorage.getItem(STORAGE_KEY);

    if (existingUser) {
        const savedUser = JSON.parse(existingUser);

        if (savedUser.email === email) {
            showMessage('register-message', 'Этот email уже зарегистрирован.');
            return;
        }
    }

    pendingUser = {
        firstName,
        lastName,
        email,
        phone,
        password,
        emailVerified: false,
        phoneVerified: false
    };

    document.getElementById('verification-email').textContent = email;
    document.getElementById('verification-phone').textContent = phone;

    document.getElementById('verification-message').textContent =
        'Демо-коды: Email — 123456, SMS — 654321';

    showPage('verification-page');

    registerForm.reset();

    console.log('Демо-код Email:', EMAIL_CODE);
    console.log('Демо-код SMS:', PHONE_CODE);
});


// ==========================================
// EMAIL AND PHONE VERIFICATION
// ==========================================

verificationForm.addEventListener('submit', function(event) {
    event.preventDefault();


if (!pendingUser) {
        showMessage(
            'verification-message',
            'Сначала необходимо пройти регистрацию.'
        );
        return;
    }

    const emailCode = document.getElementById('emailCode').value.trim();
    const phoneCode = document.getElementById('phoneCode').value.trim();

    if (emailCode !== EMAIL_CODE) {
        showMessage('verification-message', 'Неверный код подтверждения Email.');
        return;
    }

    if (phoneCode !== PHONE_CODE) {
        showMessage('verification-message', 'Неверный код подтверждения SMS.');
        return;
    }

    pendingUser.emailVerified = true;
    pendingUser.phoneVerified = true;

    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(pendingUser)
    );

    pendingUser = null;

    verificationForm.reset();

    showMessage(
        'login-message',
        'Контакты подтверждены! Теперь войдите в аккаунт.',
        true
    );

    showPage('login-page');

    showToast('Контакты успешно подтверждены!');
});


// ==========================================
// LOGIN
// ==========================================

loginForm.addEventListener('submit', function(event) {
    event.preventDefault();

    const email = document.getElementById('loginEmail').value.trim().toLowerCase();
    const password = document.getElementById('loginPassword').value;

    const savedData = localStorage.getItem(STORAGE_KEY);

    if (!savedData) {
        showMessage('login-message', 'Аккаунт не найден. Зарегистрируйтесь.');
        return;
    }

    const user = JSON.parse(savedData);

    if (user.email !== email || user.password !== password) {
        showMessage('login-message', 'Неверный email или пароль.');
        return;
    }

    if (!user.emailVerified || !user.phoneVerified) {
        showMessage('login-message', 'Сначала подтвердите контакты.');
        return;
    }

    currentUser = user;

    loginForm.reset();

    openDashboard();

    showToast('Добро пожаловать в Vice City!');
});


// ==========================================
// OPEN DASHBOARD
// ==========================================

function openDashboard() {
    if (!currentUser) return;

    document.getElementById('dashboard-fullname').textContent =
        `${currentUser.firstName} ${currentUser.lastName}`;

    document.getElementById('dashboard-email').textContent =
        currentUser.email;

    document.getElementById('sidebar-name').textContent =
        currentUser.firstName + ' ' + currentUser.lastName;

    document.getElementById('profile-avatar').textContent =
        currentUser.firstName.charAt(0).toUpperCase();

    document.getElementById('sidebar-avatar').textContent =
        currentUser.firstName.charAt(0).toUpperCase();

    document.getElementById('profileFirstName').value =
        currentUser.firstName;

    document.getElementById('profileLastName').value =
        currentUser.lastName;

    document.getElementById('profileEmail').value =
        currentUser.email;

    document.getElementById('profilePhone').value =
        currentUser.phone;

    document.getElementById('security-email').textContent =
        currentUser.email;

    document.getElementById('security-phone').textContent =
        currentUser.phone;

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
        button.classList.remove('active');

        if (button.dataset.tab === tabId) {
            button.classList.add('active');
        }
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

profileForm.addEventListener('submit', function(event) {
    event.preventDefault();

    if (!currentUser) return;

    const firstName = document.getElementById('profileFirstName').value.trim();
    const lastName = document.getElementById('profileLastName').value.trim();
    const phone = document.getElementById('profilePhone').value.trim();

    if (!firstName || !lastName || !phone) {
        showMessage('profile-message', 'Заполните все поля.');
        return;
    }

    currentUser.firstName = firstName;
    currentUser.lastName = lastName;
    currentUser.phone = phone;

    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(currentUser)
    );

    openDashboard();

    showMessage(
        'profile-message',
        'Данные успешно сохранены!',
        true
    );

    showToast('Профиль обновлён!');
});


// ==========================================
// CHANGE PASSWORD
// ==========================================

passwordForm.addEventListener('submit', function(event) {
    event.preventDefault();

    if (!currentUser) return;

    const currentPassword =
        document.getElementById('currentPassword').value;

    const newPassword =
        document.getElementById('newPassword').value;

    const repeatPassword =
        document.getElementById('repeatNewPassword').value;

    if (currentPassword !== currentUser.password) {
        showMessage('security-message', 'Текущий пароль указан неверно.');
        return;
    }

    if (newPassword.length < 6) {
        showMessage('security-message', 'Новый пароль должен содержать минимум 6 символов.');
        return;
    }

    if (newPassword !== repeatPassword) {
        showMessage('security-message', 'Новые пароли не совпадают.');
        return;
    }

    if (newPassword === currentPassword) {
        showMessage('security-message', 'Новый пароль должен отличаться от текущего.');
        return;
    }

    currentUser.password = newPassword;

    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(currentUser)
    );

    passwordForm.reset();

    showMessage(
        'security-message',
        'Пароль успешно изменён!',
        true
    );

    showToast('Пароль обновлён!');
});


// ==========================================
// LOGOUT
// ==========================================

document.getElementById('logout-button').addEventListener('click', function() {
    currentUser = null;

    loginForm.reset();
    passwordForm.reset();

    showPage('login-page');

    showToast('Вы вышли из аккаунта.');
});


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
// INITIAL STATE
// ==========================================

const existingAccount = localStorage.getItem(STORAGE_KEY);

if (existingAccount) {
    showPage('login-page');
} else {
    showPage('register-page');
}


console.log('VICE CITY SYSTEM INITIALIZED');
console.log('Registration system ready.');
console.log('Verification system ready.');
console.log('Authorization system ready.');
console.log('Dashboard system ready.');
console.log('VICE CITY APP LOADED SUCCESSFULLY');