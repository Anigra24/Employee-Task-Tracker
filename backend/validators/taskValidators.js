const { body, param, query } = require('express-validator');
const { validate } = require('../middleware/validateRequest');
const {
    rejectUnknownFields,
    requireNonEmptyBody
} = require('../middleware/rejectUnknownFields');

const ALLOWED_TASK_FIELDS = [
    'title',
    'description',
    'status',
    'dueDate',
    'employeeId',
    'projectId'
];

const TASK_STATUSES = ['TODO', 'IN_PROGRESS', 'DONE'];

const rejectUnknownTaskFields = rejectUnknownFields(
    ALLOWED_TASK_FIELDS,
    { message: 'Request contains unsupported task fields.' }
);

const isValidCalendarDate = value => {
    if (value === null) {
        return true;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        throw new Error('Due date must use YYYY-MM-DD format.');
    }

    const date = new Date(`${value}T00:00:00.000Z`);

    if (
        Number.isNaN(date.getTime()) ||
        date.toISOString().slice(0, 10) !== value
    ) {
        throw new Error('Due date is not a valid calendar date.');
    }

    return true;
};

const titleRule = ({ optional }) => {
    const chain = optional ? body('title').optional() : body('title');

    return chain
        .isString()
        .withMessage('Title must be a string.')
        .bail()
        .trim()
        .isLength({ min: 2, max: 200 })
        .withMessage('Title must be between 2 and 200 characters.');
};

const positiveIdRule = (field, label, { optional }) => {
    const chain = optional
        ? body(field).optional()
        : body(field).exists().withMessage(`${label} is required.`).bail();

    return chain
        .isInt({ min: 1 })
        .withMessage(`${label} must be a positive integer.`);
};

const sharedTaskRules = [
    body('description')
        .optional({ values: 'null' })
        .isString()
        .withMessage('Description must be a string.')
        .bail()
        .trim()
        .isLength({ max: 2000 })
        .withMessage('Description cannot exceed 2000 characters.')
        .bail()
        .customSanitizer(value => value === '' ? null : value),

    body('status')
        .optional()
        .isIn(TASK_STATUSES)
        .withMessage('Status must be TODO, IN_PROGRESS or DONE.'),

    body('dueDate')
        .optional({ values: 'null' })
        .isISO8601({
            strict: true,
            strictSeparator: true
        })
        .withMessage('Due date must be a valid date in YYYY-MM-DD format.')
        .bail()
        .custom(isValidCalendarDate)
];

const taskIdRules = validate([
    param('id')
        .isInt({ min: 1 })
        .withMessage('Task ID must be a positive integer.')
]);

const listTaskRules = validate([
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
        .isIn(TASK_STATUSES)
        .withMessage('Invalid task status.'),

    query('search')
        .optional()
        .isString()
        .bail()
        .trim()
        .isLength({ max: 100 })
        .withMessage('Search cannot exceed 100 characters.'),

    query('employeeId')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Employee ID must be a positive integer.'),

    query('projectId')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Project ID must be a positive integer.')
]);

const createTaskValidation = [
    rejectUnknownTaskFields,
    ...validate([
        titleRule({ optional: false }),
        ...sharedTaskRules,
        positiveIdRule('employeeId', 'Employee ID', { optional: false }),
        positiveIdRule('projectId', 'Project ID', { optional: false })
    ])
];

const updateTaskValidation = [
    rejectUnknownTaskFields,
    requireNonEmptyBody('Provide at least one task field to update.'),
    ...validate([
        titleRule({ optional: true }),
        ...sharedTaskRules,
        positiveIdRule('employeeId', 'Employee ID', { optional: true }),
        positiveIdRule('projectId', 'Project ID', { optional: true })
    ])
];

const statusUpdateValidation = [
    rejectUnknownFields(['status'], {
        code: 'STATUS_ONLY_UPDATE',
        message: 'Only the status field can be updated through this endpoint.',
        exactOnly: true
    }),
    ...validate([
        body('status')
            .isIn(TASK_STATUSES)
            .withMessage('Status must be TODO, IN_PROGRESS or DONE.')
    ])
];

module.exports = {
    taskIdRules,
    listTaskRules,
    createTaskValidation,
    updateTaskValidation,
    statusUpdateValidation
};
