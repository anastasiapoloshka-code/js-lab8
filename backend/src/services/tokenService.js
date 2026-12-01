const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const { prisma } = require('../config/database');

const ACCESS_SECRET = process.env.ACCESS_TOKEN_SECRET;
const REFRESH_SECRET = process.env.REFRESH_TOKEN_SECRET;

const ACCESS_EXPIRES = process.env.ACCESS_TOKEN_EXPIRES_IN || '15m';
const REFRESH_EXPIRES = process.env.REFRESH_TOKEN_EXPIRES_IN || '7d';

// Хеширование Refresh Token перед сохранением в БД
function hashToken(token) {
    return crypto
        .createHash('sha256')
        .update(token)
        .digest('hex');
}

// Создание пары токенов
async function createTokenPair(userId) {
    const accessToken = jwt.sign(
        { sub: userId },
        ACCESS_SECRET,
        { expiresIn: ACCESS_EXPIRES }
    );

    const refreshToken = jwt.sign(
        { sub: userId },
        REFRESH_SECRET,
        { expiresIn: REFRESH_EXPIRES }
    );

    const decoded = jwt.decode(refreshToken);

    await prisma.refreshToken.create({
        data: {
            userId,
            tokenHash: hashToken(refreshToken),
            expiresAt: new Date(decoded.exp * 1000)
        }
    });

    return {
        accessToken,
        refreshToken
    };
}

// Проверка Refresh Token и его ротация
async function rotateRefreshToken(token) {
    const payload = jwt.verify(token, REFRESH_SECRET);

    const tokenHash = hashToken(token);

    const storedToken = await prisma.refreshToken.findUnique({
        where: { tokenHash }
    });

    if (!storedToken || storedToken.revokedAt || storedToken.expiresAt <= new Date()) {
        throw new Error('Refresh token is invalid or revoked');
    }

    // Отзываем старый токен
    await prisma.refreshToken.update({
        where: { id: storedToken.id },
        data: { revokedAt: new Date() }
    });

    // Создаём новую пару
    return createTokenPair(payload.sub);
}

// Отзыв Refresh Token при выходе
async function revokeRefreshToken(token) {
    if (!token) return;

    const tokenHash = hashToken(token);

    await prisma.refreshToken.updateMany({
        where: {
            tokenHash,
            revokedAt: null
        },
        data: {
            revokedAt: new Date()
        }
    });
}

module.exports = {
    createTokenPair,
    rotateRefreshToken,
    revokeRefreshToken
};