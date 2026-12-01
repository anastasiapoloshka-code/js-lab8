const bcrypt = require('bcrypt');

const { prisma } = require('../config/database');

const { createTokenPair } = require('./tokenService');

// Демонстрационные коды подтверждения
const EMAIL_CODE = process.env.DEMO_EMAIL_CODE || '123456';
const PHONE_CODE = process.env.DEMO_PHONE_CODE || '654321';

// Регистрация пользователя
async function registerUser(data) {
    const {
        firstName,
        lastName,
        email,
        phone,
        password
    } = data;

    if (!firstName  || !lastName || !email || !phone || !password) {
        throw new Error('All fields are required');
    }

    if (password.length < 6) {
        throw new Error('Password must contain at least 6 characters');
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await prisma.user.findFirst({
        where: {
            OR: [
                { email: normalizedEmail },
                { phone: phone.trim() }
            ]
        }
    });

    if (existingUser) {
        throw new Error('Email or phone is already registered');
    }

    // Хешируем пароль
    const passwordHash = await bcrypt.hash(password, 12);

    // Создаём пользователя
    const user = await prisma.user.create({
        data: {
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            email: normalizedEmail,
            phone: phone.trim(),
            passwordHash
        }
    });

    // Хешируем демонстрационные коды
    const emailCodeHash = await bcrypt.hash(EMAIL_CODE, 10);
    const phoneCodeHash = await bcrypt.hash(PHONE_CODE, 10);

    // Создаём записи подтверждения
    await prisma.verificationCode.createMany({
        data: [
            {
                userId: user.id,
                type: 'EMAIL',
                codeHash: emailCodeHash,
                expiresAt: new Date(Date.now() + 15 * 60 * 1000)
            },
            {
                userId: user.id,
                type: 'PHONE',
                codeHash: phoneCodeHash,
                expiresAt: new Date(Date.now() + 15 * 60 * 1000)
            }
        ]
    });

    return {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone,
        emailVerified: false,
        phoneVerified: false
    };
}

// Подтверждение Email и телефона
async function verifyContacts(email, emailCode, phoneCode) {
    const user = await prisma.user.findUnique({
        where: {
            email: email.trim().toLowerCase()
        }
    });

    if (!user) {
        throw new Error('User not found');
    }

    if (user.emailVerified && user.phoneVerified) {
        throw new Error('Contacts are already verified');
    }

    const codes = await prisma.verificationCode.findMany({
        where: {
            userId: user.id,
            usedAt: null,
            expiresAt: {
                gt: new Date()
            }
        }
    });

    const emailRecord = codes.find(code => code.type === 'EMAIL');
    const phoneRecord = codes.find(code => code.type === 'PHONE');

    if (!emailRecord || !phoneRecord) {
        throw new Error('Verification codes are missing or expired');
    }

    const emailValid = await bcrypt.compare(
        emailCode,
        emailRecord.codeHash
    );

    const phoneValid = await bcrypt.compare(
        phoneCode,
        phoneRecord.codeHash
    );


if (!emailValid || !phoneValid) {
        throw new Error('Invalid verification code');
    }

    // Обновляем пользователя и помечаем коды использованными
    await prisma.$transaction([
        prisma.user.update({
            where: { id: user.id },
            data: {
                emailVerified: true,
                phoneVerified: true
            }
        }),

        prisma.verificationCode.updateMany({
            where: {
                userId: user.id,
                usedAt: null
            },
            data: {
                usedAt: new Date()
            }
        })
    ]);

    return {
        message: 'Contacts successfully verified'
    };
}

// Авторизация
async function loginUser(email, password) {
    const user = await prisma.user.findUnique({
        where: {
            email: email.trim().toLowerCase()
        }
    });

    if (!user) {
        throw new Error('Invalid email or password');
    }

    const passwordValid = await bcrypt.compare(
        password,
        user.passwordHash
    );

    if (!passwordValid) {
        throw new Error('Invalid email or password');
    }

    if (!user.emailVerified || !user.phoneVerified) {
        throw new Error('Please verify your contacts first');
    }

    const tokens = await createTokenPair(user.id);

    return {
        user: {
            id: user.id,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            phone: user.phone
        },
        ...tokens
    };
}

module.exports = {
    registerUser,
    verifyContacts,
    loginUser
};