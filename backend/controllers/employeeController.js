const bcrypt = require('bcrypt');
const { Op } = require('sequelize');

const {
    sequelize,
    Employee,
    Task
} = require('../models');
const { HttpError } = require('../middleware/errorHandler');

const BCRYPT_SALT_ROUNDS = 12;

const safeEmployee = employee => ({
    id: employee.id,
    name: employee.name,
    email: employee.email,
    role: employee.role,
    isActive: employee.isActive,
    createdAt: employee.createdAt,
    updatedAt: employee.updatedAt
});

// POST /api/employees
const createEmployee = async (req, res, next) => {
    try {
        const name = req.body.name.trim();
        const email = req.body.email.trim().toLowerCase();
        const password = req.body.password;
        const role = req.body.role || 'USER';

        const existingEmployee = await Employee.findOne({
            where: { email },
            attributes: ['id']
        });

        if (existingEmployee) {
            throw new HttpError(
                409,
                'EMAIL_ALREADY_EXISTS',
                'An employee with this email already exists.'
            );
        }

        const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
        const now = new Date();

        const employee = await Employee.create({
            name,
            email,
            passwordHash,
            role,
            isActive: 'Y',
            createdAt: now,
            updatedAt: now
        });

        return res.status(201).json({
            success: true,
            message: 'Employee created successfully.',
            employee: safeEmployee(employee)
        });
    } catch (error) {
        if (
            error.name === 'SequelizeUniqueConstraintError' ||
            error.original?.errorNum === 1 ||
            error.parent?.errorNum === 1
        ) {
            return next(new HttpError(
                409,
                'EMAIL_ALREADY_EXISTS',
                'An employee with this email already exists.'
            ));
        }

        next(error);
    }
};

// GET /api/employees
const getEmployees = async (req, res, next) => {
    try {
        const page = Number(req.query.page || 1);
        const limit = Number(req.query.limit || 10);
        const offset = (page - 1) * limit;

        const where = {};

        if (req.query.role) {
            where.role = req.query.role;
        }

        if (req.query.isActive) {
            where.isActive = req.query.isActive;
        }

        if (req.query.search) {
            const search = req.query.search.trim().toLowerCase();

            // INSTR avoids LIKE wildcard injection and uses bound parameters.
            where[Op.or] = [
                sequelize.where(
                    sequelize.fn(
                        'INSTR',
                        sequelize.fn('LOWER', sequelize.col('Employee.NAME')),
                        search
                    ),
                    { [Op.gt]: 0 }
                ),
                sequelize.where(
                    sequelize.fn(
                        'INSTR',
                        sequelize.fn('LOWER', sequelize.col('Employee.EMAIL')),
                        search
                    ),
                    { [Op.gt]: 0 }
                )
            ];
        }

        const result = await Employee.findAndCountAll({
            where,
            attributes: [
                'id',
                'name',
                'email',
                'role',
                'isActive',
                'createdAt',
                'updatedAt'
            ],
            order: [['id', 'ASC']],
            limit,
            offset
        });

        return res.status(200).json({
            success: true,
            employees: result.rows.map(safeEmployee),
            pagination: {
                totalRecords: result.count,
                currentPage: page,
                pageSize: limit,
                totalPages: Math.ceil(result.count / limit)
            }
        });
    } catch (error) {
        next(error);
    }
};

// DELETE /api/employees/:id
const deleteEmployee = async (req, res, next) => {
    try {
        const employeeId = Number(req.params.id);
        const requestingAdminId = Number(req.user.id);

        await sequelize.transaction(async transaction => {
            // Lock active Admin rows in ascending ID order first to serialize last-Admin checks.
            const activeAdmins = await Employee.findAll({
                where: {
                    role: 'ADMIN',
                    isActive: 'Y'
                },
                attributes: ['id'],
                order: [['id', 'ASC']],
                transaction,
                lock: transaction.LOCK.UPDATE
            });

            const employee = await Employee.findByPk(employeeId, {
                transaction,
                lock: transaction.LOCK.UPDATE
            });

            if (!employee) {
                throw new HttpError(
                    404,
                    'EMPLOYEE_NOT_FOUND',
                    'Employee was not found.'
                );
            }

            if (employeeId === requestingAdminId) {
                throw new HttpError(
                    400,
                    'SELF_DELETE_NOT_ALLOWED',
                    'You cannot delete your own account.'
                );
            }

            if (
                employee.role === 'ADMIN' &&
                employee.isActive === 'Y' &&
                activeAdmins.length <= 1
            ) {
                throw new HttpError(
                    409,
                    'LAST_ADMIN_PROTECTED',
                    'The last active Admin account cannot be deleted.'
                );
            }

            const activeTaskCount = await Task.count({
                where: {
                    employeeId,
                    status: {
                        [Op.in]: ['TODO', 'IN_PROGRESS']
                    }
                },
                transaction
            });

            if (activeTaskCount > 0) {
                throw new HttpError(
                    409,
                    'EMPLOYEE_HAS_ACTIVE_TASKS',
                    'Employee cannot be deleted while active tasks are assigned.',
                    { activeTaskCount }
                );
            }

            await employee.destroy({ transaction });
        });

        return res.status(200).json({
            success: true,
            message: 'Employee deleted successfully.',
            deletedEmployeeId: employeeId
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    createEmployee,
    getEmployees,
    deleteEmployee
};
