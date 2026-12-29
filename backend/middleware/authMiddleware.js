const jwt = require('jsonwebtoken');
const { Employee } = require('../models');
const { getAccessSecret } = require('../services/tokenService');
const { HttpError } = require('./errorHandler');

const authenticate = async (req, res, next) => {
    try {
        const authorization = req.get('authorization') || '';
        const match = authorization.match(/^Bearer\s+(.+)$/i);

        if (!match) {
            throw new HttpError(
                401,
                'AUTH_REQUIRED',
                'Authentication is required.'
            );
        }

        const payload = jwt.verify(
            match[1],
            getAccessSecret(),
            {
                algorithms: ['HS256'],
                issuer: process.env.JWT_ISSUER,
                audience: process.env.JWT_AUDIENCE
            }
        );

        const employeeId = Number(payload.sub);

        if (!Number.isInteger(employeeId) || employeeId <= 0) {
            throw new HttpError(
                401,
                'INVALID_ACCESS_TOKEN',
                'Access token is invalid.'
            );
        }

        const employee = await Employee.findByPk(employeeId, {
            attributes: [
                'id',
                'name',
                'email',
                'role',
                'isActive'
            ]
        });

        if (!employee || employee.isActive !== 'Y') {
            throw new HttpError(
                401,
                'ACCOUNT_UNAVAILABLE',
                'Account is unavailable.'
            );
        }

        req.user = {
            id: employee.id,
            name: employee.name,
            email: employee.email,
            role: employee.role
        };

        next();
    } catch (error) {
        next(error);
    }
};

module.exports = authenticate;