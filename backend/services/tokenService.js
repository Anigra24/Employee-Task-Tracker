const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const {
    sequelize,
    Employee,
    RefreshSession
} = require('../models');

// Agreed Phase 3 expiry constants (do not alter).
const ACCESS_TTL_SECONDS = 30;
const REFRESH_TTL_MS = 8 * 60 * 60 * 1000;
const MAX_REFRESH_TOKEN_LENGTH = 256;

const COOKIE_NAME = process.env.REFRESH_COOKIE_NAME || 'ett_refresh';

function getAccessSecret() {
    const secret = process.env.JWT_ACCESS_SECRET;

    if (!secret || secret.length < 32) {
        throw new Error(
            'JWT_ACCESS_SECRET must contain at least 32 characters.'
        );
    }

    return secret;
}

function hashRefreshToken(token) {
    return crypto
        .createHash('sha256')
        .update(token)
        .digest('hex');
}

function generateRefreshToken() {
    return crypto.randomBytes(48).toString('base64url');
}

function getClientMetadata(req) {
    const userAgent = req.get('user-agent');

    return {
        createdIp: req.ip ? req.ip.slice(0, 64) : null,
        userAgent: userAgent ? userAgent.slice(0, 500) : null
    };
}

function isValidRawToken(rawToken) {
    return (
        typeof rawToken === 'string' &&
        rawToken.length > 0 &&
        rawToken.length <= MAX_REFRESH_TOKEN_LENGTH
    );
}

function createAccessToken(employee) {
    return jwt.sign(
        {
            role: employee.role
        },
        getAccessSecret(),
        {
            subject: String(employee.id),
            expiresIn: ACCESS_TTL_SECONDS,
            issuer: process.env.JWT_ISSUER,
            audience: process.env.JWT_AUDIENCE,
            algorithm: 'HS256'
        }
    );
}

function getBaseCookieOptions() {
    return {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: '/api/auth'
    };
}

function setRefreshCookie(res, token, expiresAt) {
    const options = getBaseCookieOptions();

    if (expiresAt !== undefined) {
        options.maxAge = Math.max(
            0,
            new Date(expiresAt).getTime() - Date.now()
        );
    }

    res.cookie(COOKIE_NAME, token, options);
}

function clearRefreshCookie(res) {
    res.clearCookie(COOKIE_NAME, getBaseCookieOptions());
}

async function createSession(employee, req) {
    const rawToken = generateRefreshToken();
    const tokenHash = hashRefreshToken(rawToken);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + REFRESH_TTL_MS);

    await RefreshSession.create({
        employeeId: employee.id,
        tokenHash,
        familyId: crypto.randomUUID(),
        expiresAt,
        revokedAt: null,
        replacedByHash: null,
        createdAt: now,
        ...getClientMetadata(req)
    });

    return {
        refreshToken: rawToken,
        expiresAt
    };
}

async function rotateSession(rawToken, req) {
    if (!isValidRawToken(rawToken)) {
        return { error: 'INVALID' };
    }

    const oldHash = hashRefreshToken(rawToken);

    // Return error descriptors instead of throwing so revocation updates commit.
    return sequelize.transaction(async transaction => {
        const session = await RefreshSession.findOne({
            where: { tokenHash: oldHash },
            transaction,
            lock: transaction.LOCK.UPDATE
        });

        if (!session) {
            return { error: 'INVALID' };
        }

        const now = new Date();

        if (session.revokedAt) {
            await RefreshSession.update(
                { revokedAt: now },
                {
                    where: {
                        familyId: session.familyId,
                        revokedAt: null
                    },
                    transaction
                }
            );

            return { error: 'REUSE' };
        }

        if (new Date(session.expiresAt).getTime() <= now.getTime()) {
            session.revokedAt = now;
            await session.save({ transaction });

            return { error: 'EXPIRED' };
        }

        // Read without FOR UPDATE to avoid deadlock with employee deletion cascading into REFRESH_SESSIONS.
        const employee = await Employee.findByPk(session.employeeId, {
            attributes: ['id', 'name', 'email', 'role', 'isActive'],
            transaction
        });

        if (!employee || employee.isActive !== 'Y') {
            await RefreshSession.update(
                { revokedAt: now },
                {
                    where: {
                        familyId: session.familyId,
                        revokedAt: null
                    },
                    transaction
                }
            );

            return { error: 'INACTIVE' };
        }

        const newRawToken = generateRefreshToken();
        const newHash = hashRefreshToken(newRawToken);

        // Preserve the original 8-hour absolute session expiry.
        await RefreshSession.create(
            {
                employeeId: employee.id,
                tokenHash: newHash,
                familyId: session.familyId,
                expiresAt: session.expiresAt,
                revokedAt: null,
                replacedByHash: null,
                createdAt: now,
                ...getClientMetadata(req)
            },
            { transaction }
        );

        session.revokedAt = now;
        session.replacedByHash = newHash;
        await session.save({ transaction });

        return {
            employee,
            refreshToken: newRawToken,
            expiresAt: session.expiresAt
        };
    });
}

async function revokeByToken(rawToken) {
    if (!isValidRawToken(rawToken)) {
        return;
    }

    const tokenHash = hashRefreshToken(rawToken);

    await RefreshSession.update(
        { revokedAt: new Date() },
        {
            where: {
                tokenHash,
                revokedAt: null
            }
        }
    );
}

async function revokeAllEmployeeSessions(employeeId) {
    await RefreshSession.update(
        { revokedAt: new Date() },
        {
            where: {
                employeeId,
                revokedAt: null
            }
        }
    );
}

module.exports = {
    ACCESS_TTL_SECONDS,
    COOKIE_NAME,
    getAccessSecret,
    createAccessToken,
    createSession,
    rotateSession,
    revokeByToken,
    revokeAllEmployeeSessions,
    setRefreshCookie,
    clearRefreshCookie
};
