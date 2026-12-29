const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const RefreshSession = sequelize.define(
    'RefreshSession',
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            field: 'ID'
        },

        employeeId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            field: 'EMPLOYEE_ID'
        },

        tokenHash: {
            type: DataTypes.STRING(64),
            allowNull: false,
            unique: true,
            field: 'TOKEN_HASH'
        },

        familyId: {
            type: DataTypes.STRING(36),
            allowNull: false,
            field: 'FAMILY_ID'
        },

        expiresAt: {
            type: DataTypes.DATE,
            allowNull: false,
            field: 'EXPIRES_AT'
        },

        revokedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'REVOKED_AT'
        },

        replacedByHash: {
            type: DataTypes.STRING(64),
            allowNull: true,
            field: 'REPLACED_BY_HASH'
        },

        createdAt: {
            type: DataTypes.DATE,
            allowNull: false,
            field: 'CREATED_AT'
        },

        createdIp: {
            type: DataTypes.STRING(64),
            allowNull: true,
            field: 'CREATED_IP'
        },

        userAgent: {
            type: DataTypes.STRING(500),
            allowNull: true,
            field: 'USER_AGENT'
        }
    },
    {
        tableName: 'REFRESH_SESSIONS',
        timestamps: false,
        freezeTableName: true
    }
);

module.exports = RefreshSession;