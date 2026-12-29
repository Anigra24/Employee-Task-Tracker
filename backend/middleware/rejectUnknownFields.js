const isPlainObject = value => (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value)
);

const rejectUnknownFields = (allowedFields, options = {}) => {
    const {
        code = 'UNKNOWN_FIELDS',
        message = 'Request contains unsupported fields.',
        exactOnly = false
    } = options;

    return (req, res, next) => {
        if (!isPlainObject(req.body)) {
            return res.status(400).json({
                success: false,
                code: 'INVALID_REQUEST_BODY',
                message: 'Request body must be a JSON object.'
            });
        }

        const keys = Object.keys(req.body);
        const unknownFields = keys.filter(
            field => !allowedFields.includes(field)
        );

        if (unknownFields.length > 0) {
            return res.status(400).json({
                success: false,
                code,
                message,
                fields: unknownFields
            });
        }

        if (
            exactOnly &&
            allowedFields.some(field => !keys.includes(field))
        ) {
            return res.status(400).json({
                success: false,
                code,
                message
            });
        }

        next();
    };
};

const requireNonEmptyBody = (message = 'Provide at least one field to update.') => {
    return (req, res, next) => {
        if (!isPlainObject(req.body) || Object.keys(req.body).length === 0) {
            return res.status(400).json({
                success: false,
                code: 'EMPTY_UPDATE',
                message
            });
        }

        next();
    };
};

module.exports = {
    rejectUnknownFields,
    requireNonEmptyBody
};
