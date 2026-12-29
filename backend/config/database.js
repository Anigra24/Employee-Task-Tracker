require('dotenv').config();

const { Sequelize } = require('sequelize');

const requiredVariables = [
    'DB_USERNAME',
    'DB_PASSWORD',
    'DB_CONNECT_STRING'
];

for (const variable of requiredVariables) {
    if (!process.env[variable]) {
        throw new Error(
            `Missing required environment variable: ${variable}`
        );
    }
}

const sequelize = new Sequelize({
    dialect: 'oracle',

    username: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,

    dialectOptions: {
        connectString: process.env.DB_CONNECT_STRING
    },

    logging: false,

    pool: {
        max: 5,
        min: 0,
        acquire: 30000,
        idle: 10000
    },

    retry: {
        max: 2
    }
});

module.exports = sequelize;