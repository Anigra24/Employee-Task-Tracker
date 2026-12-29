
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Task = sequelize.define('Task', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        field: 'ID'
    },

    title: {
        type: DataTypes.STRING(200),
        allowNull: false,
        field: 'TITLE'
    },

    description: {
        type: DataTypes.STRING(2000),
        field: 'DESCRIPTION'
    },

    status: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'TODO',
        validate: {
            isIn: [['TODO', 'IN_PROGRESS', 'DONE']]
        },
        field: 'STATUS'
    },

    dueDate: {
        type: DataTypes.DATEONLY,
        field: 'DUE_DATE'
    },

    employeeId: {
        type: DataTypes.INTEGER,
        field: 'EMPLOYEE_ID'
    },

    projectId: {
        type: DataTypes.INTEGER,
        field: 'PROJECT_ID'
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
    tableName: 'TASKS',
    timestamps: false,
    freezeTableName: true
});

module.exports = Task;
