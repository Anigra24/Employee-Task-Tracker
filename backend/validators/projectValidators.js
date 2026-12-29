const { body, param, query } = require('express-validator');
const { validate } = require('../middleware/validateRequest');
const {
    rejectUnknownFields,
    requireNonEmptyBody
} = require('../middleware/rejectUnknownFields');

const ALLOWED_PROJECT_FIELDS = [
    'name',
    'description',
    'status',
    'managerId'
];

const PROJECT_STATUSES = ['ACTIVE', 'COMPLETED', 'ON_HOLD'];

const rejectUnknownProjectFields = rejectUnknownFields(
    ALLOWED_PROJECT_FIELDS,
    { message: 'Request contains unsupported project fields.' }
);

const nameRule = ({ optional }) => {
    const chain = optional ? body('name').optional() : body('name');

    return chain
        .isString()
        .withMessage('Project name must be a string.')
        .bail()
        .trim()
        .isLength({ min: 2, max: 150 })
        .withMessage('Project name must be between 2 and 150 characters.');
};

const sharedProjectRules = [
    body('description')
        .optional({ values: 'null' })
        .isString()
        .withMessage('Description must be a string.')
        .bail()
        .trim()
        .isLength({ max: 1000 })
        .withMessage('Description cannot exceed 1000 characters.')
        .bail()
        .customSanitizer(value => value === '' ? null : value),

    body('status')
        .optional()
        .isIn(PROJECT_STATUSES)
        .withMessage('Status must be ACTIVE, COMPLETED or ON_HOLD.'),

    body('managerId')
        .optional({ values: 'null' })
        .isInt({ min: 1 })
        .withMessage('Manager ID must be a positive integer.')
];

const projectIdRules = validate([
    param('id')
        .isInt({ min: 1 })
        .withMessage('Project ID must be a positive integer.')
]);

const listProjectRules = validate([
    query('page')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Page must be a positive integer.'),

    query('limit')
        .optional()
        .isInt({ min: 1, max: 100 })
        .withMessage('Limit must be between 1 and 100.'),

    query('status')
        .optional()
        .isIn(PROJECT_STATUSES)
        .withMessage('Invalid project status.'),

    query('managerId')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Manager ID must be a positive integer.'),

    query('search')
        .optional()
        .isString()
        .bail()
        .trim()
        .isLength({ max: 100 })
        .withMessage('Search cannot exceed 100 characters.')
]);

const createProjectValidation = [
    rejectUnknownProjectFields,
    ...validate([nameRule({ optional: false }), ...sharedProjectRules])
];

const updateProjectValidation = [
    rejectUnknownProjectFields,
    requireNonEmptyBody('Provide at least one project field to update.'),
    ...validate([nameRule({ optional: true }), ...sharedProjectRules])
];

module.exports = {
    createProjectValidation,
    updateProjectValidation,
    projectIdRules,
    listProjectRules
};
