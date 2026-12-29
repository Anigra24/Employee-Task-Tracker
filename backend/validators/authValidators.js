const { body } = require('express-validator');
const { validate } = require('../middleware/validateRequest');
const { rejectUnknownFields } = require('../middleware/rejectUnknownFields');

const loginRules = [
    rejectUnknownFields(['email', 'password'], {
        message: 'Request contains unsupported login fields.'
    }),

    ...validate([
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
            .notEmpty()
            .withMessage('Password is required.')
            .bail()
            .custom(value => {
                if (Buffer.byteLength(value, 'utf8') > 72) {
                    throw new Error('Password cannot exceed 72 bytes.');
                }

                return true;
            })
    ])
];

module.exports = {
    loginRules
};
