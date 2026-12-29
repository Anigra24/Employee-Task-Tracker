
'use strict';

module.exports = {
    tableName: 'TASK_COMMENTS',

    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('TASK_COMMENTS', {
            ID: {
                type: Sequelize.INTEGER,
                allowNull: false,
                primaryKey: true,
                autoIncrement: true
            },
            TASK_ID: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'TASKS',
                    key: 'ID'
                },
                onDelete: 'CASCADE'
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
            COMMENTER_NAME: {
                type: Sequelize.STRING(100),
                allowNull: false
            },
            COMMENT_TEXT: {
                type: Sequelize.STRING(1000),
                allowNull: false
            },
            CREATED_AT: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
            }
        });

        await queryInterface.addIndex('TASK_COMMENTS', ['TASK_ID'], {
            name: 'IDX_COMMENTS_TASK'
        });
    },

    async down(queryInterface) {
        await queryInterface.dropTable('TASK_COMMENTS');
    }
};
