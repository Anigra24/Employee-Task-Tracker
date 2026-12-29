const bcrypt = require('bcrypt');

const { Employee } = require('../models');
const tokenService = require('../services/tokenService');
const { HttpError } = require('../middleware/errorHandler');

// Used when an email is not found to equalize bcrypt comparison timing.
const DUMMY_PASSWORD_HASH =
    '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

const safeUser = employee => ({
    id: employee.id,
    name: employee.name,
    email: employee.email,
    role: employee.role
});

const login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        const employee = await Employee.findOne({
            where: { email }
        });

        const passwordMatches = await bcrypt.compare(
            password,
            employee ? employee.passwordHash : DUMMY_PASSWORD_HASH
        );

        if (!employee || !passwordMatches) {
            throw new HttpError(
                401,
                'INVALID_CREDENTIALS',
                'Invalid email or password.'
            );
        }

        if (employee.isActive !== 'Y') {
            throw new HttpError(
                403,
                'ACCOUNT_INACTIVE',
                'This account is inactive.'
            );
        }

        const accessToken = tokenService.createAccessToken(employee);
        const session = await tokenService.createSession(employee, req);

        tokenService.setRefreshCookie(
            res,
            session.refreshToken,
            session.expiresAt
        );

        return res.status(200).json({
            success: true,
            message: 'Login successful.',
            accessToken,
            tokenType: 'Bearer',
            expiresIn: tokenService.ACCESS_TTL_SECONDS,
            refreshExpiresAt: session.expiresAt,
            user: safeUser(employee)
        });
    } catch (error) {
        next(error);
    }
};

const refresh = async (req, res, next) => {
    try {
        const rawToken = req.cookies?.[tokenService.COOKIE_NAME];
        const result = await tokenService.rotateSession(rawToken, req);

        if (result.error) {
            tokenService.clearRefreshCookie(res);

            const isInactive = result.error === 'INACTIVE';
            const isReuse = result.error === 'REUSE';

            throw new HttpError(
                isInactive ? 403 : 401,
                isReuse
                    ? 'REFRESH_TOKEN_REUSE'
                    : isInactive
                        ? 'ACCOUNT_INACTIVE'
                        : 'REFRESH_SESSION_INVALID',
                isReuse
                    ? 'Refresh-token reuse detected. Please sign in again.'
                    : isInactive
                        ? 'This account is inactive.'
                        : 'Refresh session is invalid or expired. Please sign in again.'
            );
        }

        const accessToken = tokenService.createAccessToken(result.employee);

        tokenService.setRefreshCookie(
            res,
            result.refreshToken,
            result.expiresAt
        );

        return res.status(200).json({
            success: true,
            accessToken,
            tokenType: 'Bearer',
            expiresIn: tokenService.ACCESS_TTL_SECONDS,
            user: safeUser(result.employee)
        });
    } catch (error) {
        next(error);
    }
};

const logout = async (req, res, next) => {
    try {
        const rawToken = req.cookies?.[tokenService.COOKIE_NAME];

        await tokenService.revokeByToken(rawToken);
        tokenService.clearRefreshCookie(res);

        return res.status(200).json({
            success: true,
            message: 'Logout successful.'
        });
    } catch (error) {
        next(error);
    }
};

const getCurrentUser = (req, res) => {
    return res.status(200).json({
        success: true,
        user: req.user
    });
};

module.exports = {
    login,
    refresh,
    logout,
    getCurrentUser
};
