const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function connectDatabase() {
    try {
        await prisma.$connect();
        console.log('PostgreSQL connected successfully');
    } catch (error) {
        console.error('Database connection error:', error);
        throw error;
    }
}

module.exports = {
    prisma,
    connectDatabase
};