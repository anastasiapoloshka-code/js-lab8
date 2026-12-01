const {
    registerUser,
    verifyContacts,
    loginUser
} = require('../services/authService');

const {
    createTokenPair,
    rotateRefreshToken,
    revokeRefreshToken
} = require('../services/tokenService');

const REFRESH_COOKIE = 'vice_refresh';

const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/api/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000
};

// POST /api/auth/register
async function register(req, res) {
    try {
        const user = await registerUser(req.body);

        res.status(201).json({
            message: 'Registration successful. Verify your contacts.',
            user
        });
    } catch (error) {
        const status = error.message.includes('already registered')
            ? 409
            : 400;

        res.status(status).json({
            message: error.message
        });
    }
}

// POST /api/auth/verify
async function verify(req, res) {
    try {
        const { email, emailCode, phoneCode } = req.body;

        if (!email || !emailCode || !phoneCode) {
            return res.status(400).json({
                message: 'Email and both verification codes are required'
            });
        }

        const result = await verifyContacts(
            email,
            emailCode,
            phoneCode
        );

        res.json(result);
    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
}

// POST /api/auth/login
async function login(req, res) {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: 'Email and password are required'
            });
        }

        const result = await loginUser(email, password);

        res.cookie(
            REFRESH_COOKIE,
            result.refreshToken,
            cookieOptions
        );

        res.json({
            message: 'Login successful',
            user: result.user,
            accessToken: result.accessToken
        });
    } catch (error) {
        const status = error.message === 'Invalid email or password'
            ? 401
            : 400;

        res.status(status).json({
            message: error.message
        });
    }
}

// POST /api/auth/refresh
async function refresh(req, res) {
    try {
        const refreshToken = req.cookies[REFRESH_COOKIE];

        if (!refreshToken) {
            return res.status(401).json({
                message: 'Refresh token is missing'
            });
        }

        const tokens = await rotateRefreshToken(refreshToken);

        res.cookie(
            REFRESH_COOKIE,
            tokens.refreshToken,
            cookieOptions
        );

        res.json({
            message: 'Tokens refreshed',
            accessToken: tokens.accessToken
        });
    } catch (error) {
        res.clearCookie(REFRESH_COOKIE, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            path: '/api/auth'
        });

        res.status(401).json({
            message: 'Refresh token is invalid or expired'
        });
    }
}

// POST /api/auth/logout
async function logout(req, res) {
    try {
        const refreshToken = req.cookies[REFRESH_COOKIE];

        if (refreshToken) {
            await revokeRefreshToken(refreshToken);
        }

        res.clearCookie(REFRESH_COOKIE, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            path: '/api/auth'
        });

        res.json({
            message: 'Logout successful'
        });
    } catch (error) {
        res.status(500).json({
            message: 'Could not complete logout'
        });
    }
}

module.exports = {
    register,
    verify,
    login,
    refresh,
    logout
};