const { HttpError } = require('./errorHandler');

const allowRoles = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            return next(new HttpError(
                401,
                'AUTH_REQUIRED',
                'Authentication is required.'
            ));
        }

        if (!allowedRoles.includes(req.user.role)) {
            return next(new HttpError(
                403,
                'FORBIDDEN',
                'You do not have permission to perform this action.'
            ));
        }

        next();
    };
};

module.exports = allowRoles;