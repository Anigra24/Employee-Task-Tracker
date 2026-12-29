require('dotenv').config();

const sequelize = require('./config/database');
const { QueryTypes } = require('sequelize');

const requiredTables = [
    'EMPLOYEES',
    'PROJECTS',
    'TASKS',
    'TASK_COMMENTS',
    'REFRESH_SESSIONS'
];

async function verifyDatabase() {
    try {
        await sequelize.authenticate();

        console.log('\n========================================');
        console.log('       ORACLE DATABASE VERIFICATION');
        console.log('========================================');

        const existingTables = await sequelize.query(
            `SELECT table_name
             FROM user_tables
             WHERE table_name IN (
                 'EMPLOYEES',
                 'PROJECTS',
                 'TASKS',
                 'TASK_COMMENTS',
                 'REFRESH_SESSIONS'
             )
             ORDER BY table_name`,
            {
                type: QueryTypes.SELECT
            }
        );

        const existingNames = new Set(
            existingTables.map(row => row.TABLE_NAME)
        );

        let allTablesPresent = true;

        for (const tableName of requiredTables) {
            if (!existingNames.has(tableName)) {
                allTablesPresent = false;

                console.log(`${tableName}: MISSING`);
                continue;
            }

            const result = await sequelize.query(
                `SELECT COUNT(*) AS RECORD_COUNT
                 FROM "${tableName}"`,
                {
                    type: QueryTypes.SELECT
                }
            );

            console.log(
                `${tableName}: ${result[0].RECORD_COUNT} records`
            );
        }

        console.log('\n========================================');

        console.log(
            'Required tables:',
            allTablesPresent ? 'PRESENT' : 'INCOMPLETE'
        );

        console.log('========================================\n');

        if (!allTablesPresent) {
            process.exitCode = 1;
        }

    } catch (error) {
        console.error(
            'Database verification failed:',
            error.message
        );

        process.exitCode = 1;

    } finally {
        await sequelize.close();
    }
}

verifyDatabase();