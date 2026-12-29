
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Project = sequelize.define('Project', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        field: 'ID'
    },

    name: {
        type: DataTypes.STRING(150),
        allowNull: false,
        field: 'NAME'
    },

    description: {
        type: DataTypes.STRING(1000),
        field: 'DESCRIPTION'
    },

    status: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'ACTIVE',
        validate: {
            isIn: [['ACTIVE', 'COMPLETED', 'ON_HOLD']]
        },
        field: 'STATUS'
    },

    managerId: {
        type: DataTypes.INTEGER,
        field: 'MANAGER_ID'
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
    tableName: 'PROJECTS',
    timestamps: false,
    freezeTableName: true
});

module.exports = Project;
