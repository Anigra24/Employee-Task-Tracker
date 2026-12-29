const { body, param, query } = require('express-validator');
const { validate } = require('../middleware/validateRequest');
const { rejectUnknownFields } = require('../middleware/rejectUnknownFields');

const createEmployeeRules = [
    rejectUnknownFields(['name', 'email', 'password', 'role'], {
        message: 'Request contains unsupported employee fields.'
    }),

    ...validate([
        body('name')
            .isString()
            .withMessage('Name must be a string.')
            .bail()
            .trim()
            .isLength({ min: 2, max: 100 })
            .withMessage('Name must be between 2 and 100 characters.'),

        body('email')
            .isString()
            .withMessage('Email must be a string.')
            .bail()
            .trim()
            .isLength({ max: 255 })
            .withMessage('Email cannot exceed 255 characters.')
            .bail()
            .isEmail()
            .withMessage('A valid email address is required.')
            .bail()
            .customSanitizer(value => value.toLowerCase()),

        body('password')
            .isString()
            .withMessage('Password must be a string.')
            .bail()
            .isLength({ min: 8, max: 72 })
            .withMessage('Password must be between 8 and 72 characters.')
            .bail()
            .custom(value => {
                if (Buffer.byteLength(value, 'utf8') > 72) {
                    throw new Error('Password cannot exceed 72 bytes.');
                }

                return true;
            }),

        body('role')
            .optional()
            .isIn(['ADMIN', 'USER'])
            .withMessage('Role must be ADMIN or USER.')
    ])
];

const employeeIdRules = validate([
    param('id')
        .isInt({ min: 1 })
        .withMessage('Employee ID must be a positive integer.')
]);

const listEmployeeRules = validate([
    query('page')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Page must be a positive integer.'),

    query('limit')
        .optional()
        .isInt({ min: 1, max: 100 })
        .withMessage('Limit must be between 1 and 100.'),

    query('role')
        .optional()
        .isIn(['ADMIN', 'USER'])
        .withMessage('Role must be ADMIN or USER.'),

    query('isActive')
        .optional()
        .isIn(['Y', 'N'])
        .withMessage('isActive must be Y or N.'),

    query('search')
        .optional()
        .isString()
        .bail()
        .trim()
        .isLength({ max: 100 })
        .withMessage('Search cannot exceed 100 characters.')
]);

module.exports = {
    createEmployeeRules,
    employeeIdRules,
    listEmployeeRules
};
