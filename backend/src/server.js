require('dotenv').config();

const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const {
    connectDatabase,
    prisma
} = require('./config/database');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');

const app = express();

// Middleware
app.use(cors({
    origin: process.env.FRONTEND_URL,
    credentials: true
}));

app.use(express.json());
app.use(cookieParser());

// Проверка сервера
app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        service: 'MONOCHROME API',
        message: 'Backend is running'
    });
});

// Проверка PostgreSQL
app.get('/api/health/database', async (req, res) => {
    try {
        await prisma.$queryRaw`SELECT 1`;

        res.json({
            status: 'ok',
            database: 'PostgreSQL',
            connected: true
        });
    } catch (error) {
        res.status(500).json({
            status: 'error',
            connected: false
        });
    }
});

// Маршруты авторизации
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);

// Обработка неизвестных маршрутов
app.use((req, res) => {
    res.status(404).json({
        message: 'Route not found'
    });
});

// Запуск сервера
const PORT = process.env.PORT || 3000;

async function startServer() {
    try {
        await connectDatabase();

        app.listen(PORT, () => {
            console.log('------------------------------');
            console.log('MONOCHROME API');
            console.log(`Server: http://localhost:${PORT}`);
            console.log('PostgreSQL: connected');
            console.log('Auth routes: ready');
            console.log('------------------------------');
        });
    } catch (error) {
        console.error('Server startup failed:', error);
        process.exit(1);
    }
}

startServer();