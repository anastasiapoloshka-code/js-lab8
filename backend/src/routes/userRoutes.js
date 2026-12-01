const express = require('express');

const router = express.Router();

const authenticateToken = require('../middleware/authMiddleware');

const {
    getProfile,
    updateProfile,
    changePassword
} = require('../controllers/userController');

// Все маршруты требуют действительный Access Token
router.use(authenticateToken);

router.get('/me', getProfile);

router.patch('/me', updateProfile);

router.patch('/password', changePassword);

module.exports = router;