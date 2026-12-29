
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const TaskComment = sequelize.define('TaskComment', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        field: 'ID'
    },

    taskId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: 'TASK_ID'
    },

    employeeId: {
        type: DataTypes.INTEGER,
        field: 'EMPLOYEE_ID'
    },

    commenterName: {
        type: DataTypes.STRING(100),
        allowNull: false,
        field: 'COMMENTER_NAME'
    },

    commentText: {
        type: DataTypes.STRING(1000),
        allowNull: false,
        field: 'COMMENT_TEXT'
    },

    createdAt: {
        type: DataTypes.DATE,
        field: 'CREATED_AT'
    }
}, {
    tableName: 'TASK_COMMENTS',
    timestamps: false,
    freezeTableName: true
});

module.exports = TaskComment;
