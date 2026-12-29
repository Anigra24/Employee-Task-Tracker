
'use strict';

module.exports = {
    tableName: 'PROJECTS',

    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('PROJECTS', {
            ID: {
                type: Sequelize.INTEGER,
                allowNull: false,
                primaryKey: true,
                autoIncrement: true
            },
            NAME: {
                type: Sequelize.STRING(150),
                allowNull: false
            },
            DESCRIPTION: {
                type: Sequelize.STRING(1000),
                allowNull: true
            },
            STATUS: {
                type: Sequelize.STRING(20),
                allowNull: false,
                defaultValue: 'ACTIVE'
            },
            MANAGER_ID: {
                type: Sequelize.INTEGER,
                allowNull: true,
                references: {
                    model: 'EMPLOYEES',
                    key: 'ID'
                },
                onDelete: 'SET NULL'
            },
            CREATED_AT: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
            },
            UPDATED_AT: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
            }
        });

        await queryInterface.addConstraint('PROJECTS', {
            fields: ['STATUS'],
            type: 'check',
            name: 'CK_PROJECTS_STATUS',
            where: {
                STATUS: ['ACTIVE', 'COMPLETED', 'ON_HOLD']
            }
        });
    },

    async down(queryInterface) {
        await queryInterface.dropTable('PROJECTS');
    }
};
