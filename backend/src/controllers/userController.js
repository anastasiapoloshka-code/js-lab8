const bcrypt = require('bcrypt');
const { prisma } = require('../config/database');

// GET /api/users/me
async function getProfile(req, res) {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.userId },
            select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                phone: true,
                emailVerified: true,
                phoneVerified: true,
                createdAt: true
            }
        });

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        res.json({ user });
    } catch (error) {
        res.status(500).json({
            message: 'Could not load profile'
        });
    }
}

// PATCH /api/users/me
async function updateProfile(req, res) {
    try {
        const { firstName, lastName, phone } = req.body;

        if (
            typeof firstName !== 'string' ||
            typeof lastName !== 'string' ||
            typeof phone !== 'string' ||
            !firstName.trim() ||
            !lastName.trim() ||
            !phone.trim()
        ) {
            return res.status(400).json({
                message: 'All profile fields are required'
            });
        }

        const user = await prisma.user.update({
            where: { id: req.userId },
            data: {
                firstName: firstName.trim(),
                lastName: lastName.trim(),
                phone: phone.trim()
            },
            select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                phone: true,
                emailVerified: true,
                phoneVerified: true
            }
        });

        res.json({
            message: 'Profile successfully updated',
            user
        });

    } catch (error) {
        if (error.code === 'P2002') {
            return res.status(409).json({
                message: 'This phone number is already registered'
            });
        }

        res.status(500).json({
            message: 'Could not update profile'
        });
    }
}

// PATCH /api/users/password
async function changePassword(req, res) {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                message: 'Both passwords are required'
            });
        }

        if (newPassword.length < 8) {
            return res.status(400).json({
                message: 'New password must contain at least 8 characters'
            });
        }

        const user = await prisma.user.findUnique({
            where: { id: req.userId }
        });

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        const passwordValid = await bcrypt.compare(
            currentPassword,
            user.passwordHash
        );

        if (!passwordValid) {
            return res.status(401).json({
                message: 'Current password is incorrect'
            });
        }

        const samePassword = await bcrypt.compare(
            newPassword,
            user.passwordHash
        );

        if (samePassword) {
            return res.status(400).json({
                message: 'New password must differ from current password'
            });
        }

        const passwordHash = await bcrypt.hash(newPassword, 12);


await prisma.$transaction([
            prisma.user.update({
                where: { id: req.userId },
                data: { passwordHash }
            }),

            // Отзываем все активные сессии пользователя
            prisma.refreshToken.updateMany({
                where: {
                    userId: req.userId,
                    revokedAt: null
                },
                data: {
                    revokedAt: new Date()
                }
            })
        ]);

        res.json({
            message: 'Password successfully changed. Please log in again.'
        });

    } catch (error) {
        res.status(500).json({
            message: 'Could not change password'
        });
    }
}

module.exports = {
    getProfile,
    updateProfile,
    changePassword
};