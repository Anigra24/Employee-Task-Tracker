
'use strict';

module.exports = {
    tableName: 'EMPLOYEES',

    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('EMPLOYEES', {
            ID: {
                type: Sequelize.INTEGER,
                allowNull: false,
                primaryKey: true,
                autoIncrement: true
            },
            NAME: {
                type: Sequelize.STRING(100),
                allowNull: false
            },
            EMAIL: {
                type: Sequelize.STRING(255),
                allowNull: false,
                unique: true
            },
            PASSWORD_HASH: {
                type: Sequelize.STRING(255),
                allowNull: false
            },
            ROLE: {
                type: Sequelize.STRING(10),
                allowNull: false,
                defaultValue: 'USER'
            },
            IS_ACTIVE: {
                type: Sequelize.CHAR(1),
                allowNull: false,
                defaultValue: 'Y'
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

        await queryInterface.addConstraint('EMPLOYEES', {
            fields: ['ROLE'],
            type: 'check',
            name: 'CK_EMPLOYEES_ROLE',
            where: {
                ROLE: ['ADMIN', 'USER']
            }
        });

        await queryInterface.addConstraint('EMPLOYEES', {
            fields: ['IS_ACTIVE'],
            type: 'check',
            name: 'CK_EMPLOYEES_ACTIVE',
            where: {
                IS_ACTIVE: ['Y', 'N']
            }
        });
    },

    async down(queryInterface) {
        await queryInterface.dropTable('EMPLOYEES');
    }
};
