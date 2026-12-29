
'use strict';

module.exports = {
    tableName: 'REFRESH_SESSIONS',

    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('REFRESH_SESSIONS', {
            ID: {
                type: Sequelize.INTEGER,
                allowNull: false,
                primaryKey: true,
                autoIncrement: true
            },
            EMPLOYEE_ID: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'EMPLOYEES',
                    key: 'ID'
                },
                onDelete: 'CASCADE'
            },
            TOKEN_HASH: {
                type: Sequelize.STRING(64),
                allowNull: false,
                unique: true
            },
            FAMILY_ID: {
                type: Sequelize.STRING(36),
                allowNull: false
            },
            EXPIRES_AT: {
                type: Sequelize.DATE,
                allowNull: false
            },
            REVOKED_AT: {
                type: Sequelize.DATE,
                allowNull: true
            },
            REPLACED_BY_HASH: {
                type: Sequelize.STRING(64),
                allowNull: true
            },
            CREATED_AT: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
            },
            CREATED_IP: {
                type: Sequelize.STRING(64),
                allowNull: true
            },
            USER_AGENT: {
                type: Sequelize.STRING(500),
                allowNull: true
            }
        });

        await queryInterface.addIndex('REFRESH_SESSIONS', ['EMPLOYEE_ID'], {
            name: 'IDX_REFRESH_EMPLOYEE'
        });

        await queryInterface.addIndex('REFRESH_SESSIONS', ['FAMILY_ID'], {
            name: 'IDX_REFRESH_FAMILY'
        });

        await queryInterface.addIndex('REFRESH_SESSIONS', ['EXPIRES_AT'], {
            name: 'IDX_REFRESH_EXPIRY'
        });
    },

    async down(queryInterface) {
        await queryInterface.dropTable('REFRESH_SESSIONS');
    }
};
