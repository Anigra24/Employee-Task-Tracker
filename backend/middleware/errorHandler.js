class HttpError extends Error {
    constructor(status, code, message, details = {}) {
        super(message);
        this.name = 'HttpError';
        this.status = status;
        this.code = code;
        this.details = details;
    }
}

const getOracleErrorNum = error => {
    const num = error?.original?.errorNum ?? error?.parent?.errorNum;
    return Number.isInteger(num) ? num : null;
};

const sendError = (res, status, code, message, details = {}) => {
    return res.status(status).json({
        success: false,
        code,
        message,
        ...details
    });
};

const errorHandler = (error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }

    if (error instanceof HttpError) {
        return sendError(
            res,
            error.status,
            error.code,
            error.message,
            error.details
        );
    }

    if (error.code === 'ORIGIN_NOT_ALLOWED') {
        return sendError(
            res,
            403,
            'ORIGIN_NOT_ALLOWED',
            'Request origin is not allowed.'
        );
    }

    if (
        error.name === 'TokenExpiredError' ||
        error.name === 'JsonWebTokenError' ||
        error.name === 'NotBeforeError'
    ) {
        return sendError(
            res,
            401,
            'INVALID_OR_EXPIRED_ACCESS_TOKEN',
            'Access token is invalid or expired.'
        );
    }

    if (error.type === 'entity.parse.failed') {
        return sendError(
            res,
            400,
            'INVALID_JSON',
            'Request body contains invalid JSON.'
        );
    }

    if (error.type === 'entity.too.large') {
        return sendError(
            res,
            413,
            'PAYLOAD_TOO_LARGE',
            'Request body exceeds the allowed size.'
        );
    }

    if (error.name === 'SequelizeValidationError') {
        const errors = Array.isArray(error.errors)
            ? error.errors.map(item => ({
                field: item.path,
                message: 'Invalid value.'
            }))
            : undefined;

        return sendError(
            res,
            400,
            'VALIDATION_ERROR',
            'Submitted data failed validation.',
            errors && errors.length > 0 ? { errors } : {}
        );
    }

    const oracleErrorNum = getOracleErrorNum(error);

    if (
        error.name === 'SequelizeUniqueConstraintError' ||
        oracleErrorNum === 1
    ) {
        return sendError(
            res,
            409,
            'DUPLICATE_RECORD',
            'A record with the supplied unique value already exists.'
        );
    }

    if (
        error.name === 'SequelizeForeignKeyConstraintError' ||
        oracleErrorNum === 2291 ||
        oracleErrorNum === 2292
    ) {
        return sendError(
            res,
            409,
            'DATABASE_RELATIONSHIP_CONFLICT',
            'The operation conflicts with an existing database relationship.'
        );
    }

    if (
        oracleErrorNum === 2290 ||
        oracleErrorNum === 1400 ||
        oracleErrorNum === 12899
    ) {
        return sendError(
            res,
            400,
            'VALIDATION_ERROR',
            'Submitted data violates database constraints.'
        );
    }

    if (oracleErrorNum === 54 || oracleErrorNum === 60) {
        return sendError(
            res,
            409,
            'CONCURRENT_MODIFICATION',
            'The resource is currently being modified by another request. Please retry.'
        );
    }

    if (
        error.name === 'SequelizeConnectionError' ||
        error.name === 'SequelizeConnectionRefusedError' ||
        error.name === 'SequelizeConnectionTimedOutError' ||
        error.name === 'SequelizeConnectionAcquireTimeoutError' ||
        error.name === 'SequelizeHostNotReachableError'
    ) {
        console.error('Database availability error:', {
            name: error.name,
            oracleErrorNum,
            method: req.method,
            path: req.originalUrl
        });

        return sendError(
            res,
            503,
            'SERVICE_UNAVAILABLE',
            'Database service is temporarily unavailable.'
        );
    }

    // Log diagnostic metadata only; never log headers, cookies, bodies, or SQL binds.
    const logPayload = {
        name: error.name,
        message: error.message,
        oracleErrorNum,
        method: req.method,
        path: req.originalUrl
    };

    if (process.env.NODE_ENV !== 'production') {
        logPayload.stack = error.stack;
    }

    console.error('Unhandled API error:', logPayload);

    return sendError(
        res,
        500,
        'INTERNAL_SERVER_ERROR',
        'An unexpected server error occurred.'
    );
};

module.exports = {
    errorHandler,
    HttpError
};
