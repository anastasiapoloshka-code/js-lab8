const jwt = require('jsonwebtoken');

function authenticateToken(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
            message: 'Access token is required'
        });
    }

    const token = authHeader.split(' ')[1];

    try {
        const payload = jwt.verify(
            token,
            process.env.ACCESS_TOKEN_SECRET
        );

        req.userId = payload.sub;

        next();
    } catch (error) {
        return res.status(401).json({
            message: 'Access token is invalid or expired'
        });
    }
}

module.exports = authenticateToken;