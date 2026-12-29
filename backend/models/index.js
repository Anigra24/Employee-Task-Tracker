const sequelize = require('../config/database');

const Employee = require('./Employee');
const Project = require('./Project');
const Task = require('./Task');
const TaskComment = require('./TaskComment');
const RefreshSession = require('./RefreshSession');

// Employee - Projects
Employee.hasMany(Project, {
    foreignKey: 'managerId',
    as: 'managedProjects'
});

Project.belongsTo(Employee, {
    foreignKey: 'managerId',
    as: 'manager'
});

// Employee - Tasks
Employee.hasMany(Task, {
    foreignKey: 'employeeId',
    as: 'assignedTasks'
});

Task.belongsTo(Employee, {
    foreignKey: 'employeeId',
    as: 'assignee'
});

// Project - Tasks
Project.hasMany(Task, {
    foreignKey: 'projectId',
    as: 'tasks'
});

Task.belongsTo(Project, {
    foreignKey: 'projectId',
    as: 'project'
});

// Task - Comments
Task.hasMany(TaskComment, {
    foreignKey: 'taskId',
    as: 'comments',
    onDelete: 'CASCADE'
});

TaskComment.belongsTo(Task, {
    foreignKey: 'taskId',
    as: 'task'
});

// Employee - Comments
Employee.hasMany(TaskComment, {
    foreignKey: 'employeeId',
    as: 'comments'
});

TaskComment.belongsTo(Employee, {
    foreignKey: 'employeeId',
    as: 'commenter'
});

// Employee - Refresh Sessions
Employee.hasMany(RefreshSession, {
    foreignKey: 'employeeId',
    as: 'refreshSessions'
});

RefreshSession.belongsTo(Employee, {
    foreignKey: 'employeeId',
    as: 'employee'
});

module.exports = {
    sequelize,
    Employee,
    Project,
    Task,
    TaskComment,
    RefreshSession
};