const { body, param, query } = require('express-validator');
const { validate } = require('../middleware/validateRequest');
const { rejectUnknownFields } = require('../middleware/rejectUnknownFields');

const taskIdRules = validate([
    param('taskId')
        .isInt({ min: 1 })
        .withMessage('Task ID must be a positive integer.')
]);

const createCommentValidation = [
    rejectUnknownFields(['commentText'], {
        message: 'Request contains unsupported comment fields.'
    }),

    ...validate([
        body('commentText')
            .isString()
            .withMessage('Comment must be a string.')
            .bail()
            .trim()
            .isLength({ min: 1, max: 1000 })
            .withMessage('Comment must be between 1 and 1000 characters.')
    ])
];

const listCommentRules = validate([
    query('page')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Page must be a positive integer.'),

    query('limit')
        .optional()
        .isInt({ min: 1, max: 100 })
        .withMessage('Limit must be between 1 and 100.')
]);

module.exports = {
    taskIdRules,
    createCommentValidation,
    listCommentRules
};
