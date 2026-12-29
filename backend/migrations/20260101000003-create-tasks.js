
'use strict';

module.exports = {
    tableName: 'TASKS',

    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('TASKS', {
            ID: {
                type: Sequelize.INTEGER,
                allowNull: false,
                primaryKey: true,
                autoIncrement: true
            },
            TITLE: {
                type: Sequelize.STRING(200),
                allowNull: false
            },
            DESCRIPTION: {
                type: Sequelize.STRING(2000),
                allowNull: true
            },
            STATUS: {
                type: Sequelize.STRING(20),
                allowNull: false,
                defaultValue: 'TODO'
            },
            DUE_DATE: {
                type: Sequelize.DATE,
                allowNull: true
            },
            EMPLOYEE_ID: {
                type: Sequelize.INTEGER,
                allowNull: true,
                references: {
                    model: 'EMPLOYEES',
                    key: 'ID'
                },
                onDelete: 'SET NULL'
            },
            PROJECT_ID: {
                type: Sequelize.INTEGER,
                allowNull: true,
                references: {
                    model: 'PROJECTS',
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

        await queryInterface.addConstraint('TASKS', {
            fields: ['STATUS'],
            type: 'check',
            name: 'CK_TASKS_STATUS',
            where: {
                STATUS: ['TODO', 'IN_PROGRESS', 'DONE']
            }
        });

        await queryInterface.addIndex('TASKS', ['STATUS'], {
            name: 'IDX_TASKS_STATUS'
        });

        await queryInterface.addIndex('TASKS', ['EMPLOYEE_ID'], {
            name: 'IDX_TASKS_EMPLOYEE'
        });

        await queryInterface.addIndex('TASKS', ['PROJECT_ID'], {
            name: 'IDX_TASKS_PROJECT'
        });
    },

    async down(queryInterface) {
        await queryInterface.dropTable('TASKS');
    }
};
