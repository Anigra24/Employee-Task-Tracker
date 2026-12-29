
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Employee = sequelize.define('Employee', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        field: 'ID'
    },

    name: {
        type: DataTypes.STRING(100),
        allowNull: false,
        field: 'NAME'
    },

    email: {
        type: DataTypes.STRING(255),
        allowNull: false,
        unique: true,
        validate: {
            isEmail: true
        },
        field: 'EMAIL'
    },

    passwordHash: {
        type: DataTypes.STRING(255),
        allowNull: false,
        field: 'PASSWORD_HASH'
    },

    role: {
        type: DataTypes.STRING(10),
        allowNull: false,
        defaultValue: 'USER',
        validate: {
            isIn: [['ADMIN', 'USER']]
        },
        field: 'ROLE'
    },

    isActive: {
        type: DataTypes.STRING(1),
        allowNull: false,
        defaultValue: 'Y',
        validate: {
            isIn: [['Y', 'N']]
        },
        field: 'IS_ACTIVE'
    },

    createdAt: {
        type: DataTypes.DATE,
        field: 'CREATED_AT'
    },

    updatedAt: {
        type: DataTypes.DATE,
        field: 'UPDATED_AT'
    }
}, {
    tableName: 'EMPLOYEES',
    timestamps: false,
    freezeTableName: true
});

module.exports = Employee;
