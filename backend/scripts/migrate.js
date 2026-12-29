
'use strict';

require('dotenv').config();

const fs = require('fs');
const path = require('path');
const { QueryTypes, Sequelize } = require('sequelize');
const sequelize = require('../config/database');

const MIGRATIONS_DIR = path.join(__dirname, '..', 'migrations');
const META_TABLE = 'SequelizeMeta';

function loadMigrationFiles() {
    if (!fs.existsSync(MIGRATIONS_DIR)) {
        return [];
    }

    return fs.readdirSync(MIGRATIONS_DIR)
        .filter(file => file.endsWith('.js'))
        .sort()
        .map(name => ({
            name,
            migration: require(path.join(MIGRATIONS_DIR, name))
        }));
}

async function getExistingUserTables() {
    const rows = await sequelize.query(
        'SELECT table_name FROM user_tables',
        { type: QueryTypes.SELECT }
    );

    return new Set(
        rows.map(row => row.TABLE_NAME || row.table_name)
    );
}

async function ensureMetaTable(existingTables) {
    if (existingTables.has(META_TABLE)) {
        return;
    }

    await sequelize.query(`
        CREATE TABLE "${META_TABLE}" (
            "name" VARCHAR2(255) NOT NULL,
            CONSTRAINT PK_SEQUELIZE_META PRIMARY KEY ("name")
        )
    `);

    existingTables.add(META_TABLE);
}

async function getAppliedMigrations(existingTables) {
    if (!existingTables.has(META_TABLE)) {
        return [];
    }

    const rows = await sequelize.query(
        `SELECT "name" FROM "${META_TABLE}" ORDER BY "name" ASC`,
        { type: QueryTypes.SELECT }
    );

    return rows.map(row => row.name || row.NAME);
}

async function recordMigration(name) {
    await sequelize.query(
        `INSERT INTO "${META_TABLE}" ("name") VALUES (:name)`,
        {
            replacements: { name },
            type: QueryTypes.INSERT
        }
    );
}

async function removeMigrationRecord(name) {
    await sequelize.query(
        `DELETE FROM "${META_TABLE}" WHERE "name" = :name`,
        {
            replacements: { name },
            type: QueryTypes.DELETE
        }
    );
}

async function runStatus() {
    const files = loadMigrationFiles();
    const existingTables = await getExistingUserTables();
    const applied = new Set(
        await getAppliedMigrations(existingTables)
    );

    console.log('\nMigration Status:');

    for (const { name, migration } of files) {
        if (applied.has(name)) {
            console.log(`  [up]       ${name}`);
        } else if (
            migration.tableName &&
            existingTables.has(migration.tableName)
        ) {
            console.log(`  [baseline] ${name}`);
        } else {
            console.log(`  [down]     ${name}`);
        }
    }

    console.log('');
}

async function runBaseline() {
    const files = loadMigrationFiles();
    const existingTables = await getExistingUserTables();

    await ensureMetaTable(existingTables);

    const applied = new Set(
        await getAppliedMigrations(existingTables)
    );

    let baselined = 0;

    for (const { name, migration } of files) {
        if (applied.has(name)) {
            continue;
        }

        if (
            migration.tableName &&
            existingTables.has(migration.tableName)
        ) {
            await recordMigration(name);

            console.log(`Baselined: ${name}`);
            baselined++;
        } else {
            console.log(`Skipped: ${name}`);
        }
    }

    if (baselined === 0) {
        console.log('No existing tables require baselining.');
    }
}

async function runUp() {
    const files = loadMigrationFiles();
    const queryInterface = sequelize.getQueryInterface();

    const existingTables = await getExistingUserTables();

    await ensureMetaTable(existingTables);

    const applied = new Set(
        await getAppliedMigrations(existingTables)
    );

    const pending = files.filter(
        ({ name }) => !applied.has(name)
    );

    if (pending.length === 0) {
        console.log('All migrations are up to date.');
        return;
    }

    for (const { name, migration } of pending) {
        if (
            migration.tableName &&
            existingTables.has(migration.tableName)
        ) {
            throw new Error(
                `Table ${migration.tableName} already exists. ` +
                'Run db:migrate:baseline before migrating.'
            );
        }

        console.log(`Applying: ${name}`);

        await migration.up(queryInterface, Sequelize);

        await recordMigration(name);

        if (migration.tableName) {
            existingTables.add(migration.tableName);
        }

        console.log(`Applied: ${name}`);
    }
}

async function runUndo() {
    throw new Error(
        'Automatic rollback is disabled for this baseline-aware runner. ' +
        'Use a separately verified rollback procedure.'
    );
}

async function main() {
    const command = process.argv[2] || 'up';

    try {
        await sequelize.authenticate();

        switch (command) {
            case 'up':
                await runUp();
                break;

            case 'status':
                await runStatus();
                break;

            case 'baseline':
                await runBaseline();
                break;

            case 'undo':
            case 'undo:all':
                await runUndo();
                break;

            default:
                throw new Error(`Unknown migration command: ${command}`);
        }
    } catch (error) {
        console.error('Migration error:', error.message);
        process.exitCode = 1;
    } finally {
        await sequelize.close();
    }
}

main();
