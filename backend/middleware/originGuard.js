const getAllowedOrigins = () => (process.env.CLIENT_URL || '')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);

const originGuard = (req, res, next) => {
    const origin = req.get('origin');

    // Non-browser API clients (e.g. Postman) may omit Origin.
    if (!origin) {
        return next();
    }

    if (!getAllowedOrigins().includes(origin)) {
        return res.status(403).json({
            success: false,
            code: 'ORIGIN_NOT_ALLOWED',
            message: 'Request origin is not allowed.'
        });
    }

    next();
};

module.exports = originGuard;