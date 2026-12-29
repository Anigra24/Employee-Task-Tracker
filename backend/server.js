require('dotenv').config();

const app = require('./app');
const { sequelize } = require('./models');

const REQUIRED_ENV_VARIABLES = [
    'DB_USERNAME',
    'DB_PASSWORD',
    'DB_CONNECT_STRING',
    'JWT_ACCESS_SECRET',
    'JWT_ISSUER',
    'JWT_AUDIENCE',
    'CLIENT_URL'
];

function validateEnvironment() {
    for (const variable of REQUIRED_ENV_VARIABLES) {
        if (!process.env[variable]) {
            throw new Error(
                `Missing required environment variable: ${variable}`
            );
        }
    }

    if (process.env.JWT_ACCESS_SECRET.length < 32) {
        throw new Error(
            'JWT_ACCESS_SECRET must contain at least 32 characters.'
        );
    }

    const port = Number(process.env.PORT || 5000);

    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error('PORT must be a valid integer between 1 and 65535.');
    }

    return port;
}

let server;
let isShuttingDown = false;

async function shutdown(signal) {
    if (isShuttingDown) {
        return;
    }

    isShuttingDown = true;
    console.log(`Received ${signal}. Shutting down gracefully...`);

    const closeHttpServer = () => new Promise(resolve => {
        if (!server) {
            return resolve();
        }

        server.close(err => {
            if (err) {
                console.error('Error closing HTTP server:', err.message);
            }
            resolve();
        });
    });

    try {
        await closeHttpServer();
        await sequelize.close();
        console.log('Shutdown complete.');
    } catch (error) {
        console.error('Error during shutdown:', error.message);
        process.exitCode = 1;
    }
}

async function startServer() {
    try {
        const port = validateEnvironment();

        await sequelize.authenticate();
        console.log('Oracle database connection established.');

        server = app.listen(port, () => {
            console.log(`Employee Task Tracker API running on port ${port}.`);
        });

        process.once('SIGINT', () => shutdown('SIGINT'));
        process.once('SIGTERM', () => shutdown('SIGTERM'));
    } catch (error) {
        console.error('Application startup failed:', error.message);
        process.exitCode = 1;

        try {
            await sequelize.close();
        } catch (closeError) {
            console.error('Error closing database pool:', closeError.message);
        }
    }
}

if (require.main === module) {
    startServer();
}

module.exports = { startServer, shutdown };
