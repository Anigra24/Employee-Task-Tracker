require('dotenv').config();

const sequelize = require('./config/database');

async function testConnection() {
    try {
        await sequelize.authenticate();

        console.log('\n================================');
        console.log('ORACLE DATABASE CONNECTED');
        console.log('================================');

        console.log(
            `Service: ${process.env.DB_CONNECT_STRING}`
        );

        console.log('Sequelize authentication successful.');

    } catch (error) {
        console.error('\nOracle connection failed:');
        console.error(error.message);

        process.exitCode = 1;

    } finally {
        await sequelize.close();
    }
}

testConnection();