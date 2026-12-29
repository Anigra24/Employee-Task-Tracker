const { Op } = require('sequelize');

const {
    sequelize,
    Employee,
    Project,
    Task
} = require('../models');
const { HttpError } = require('../middleware/errorHandler');

const MAX_LOCK_RETRIES = 2;

const taskIncludes = [
    {
        model: Employee,
        as: 'assignee',
        attributes: ['id', 'name', 'email', 'role'],
        required: false
    },
    {
        model: Project,
        as: 'project',
        attributes: ['id', 'name', 'status'],
        required: false
    }
];

const safeTask = task => ({
    id: task.id,
    title: task.title,
    description: task.description,
    status: task.status,
    dueDate: task.dueDate,
    employeeId: task.employeeId,
    projectId: task.projectId,

    assignee: task.assignee
        ? {
            id: task.assignee.id,
            name: task.assignee.name,
            email: task.assignee.email,
            role: task.assignee.role
        }
        : null,

    project: task.project
        ? {
            id: task.project.id,
            name: task.project.name,
            status: task.project.status
        }
        : null,

    createdAt: task.createdAt,
    updatedAt: task.updatedAt
});

const isAdmin = user => user.role === 'ADMIN';

const normalizePositiveIds = ids => {
    const unique = new Set();

    for (const id of ids) {
        if (id !== null && id !== undefined) {
            unique.add(Number(id));
        }
    }

    return Array.from(unique).sort((a, b) => a - b);
};

// Global lock ordering: Employee (ASC ID) -> Project (ASC ID) -> Task (ASC ID).
const lockEmployeesByIds = async (ids, transaction) => {
    const sortedIds = normalizePositiveIds(ids);

    if (sortedIds.length === 0) {
        return new Map();
    }

    const rows = await Employee.findAll({
        where: { id: { [Op.in]: sortedIds } },
        attributes: ['id', 'isActive'],
        order: [['id', 'ASC']],
        transaction,
        lock: transaction.LOCK.UPDATE
    });

    return new Map(rows.map(row => [Number(row.id), row]));
};

const lockProjectsByIds = async (ids, transaction) => {
    const sortedIds = normalizePositiveIds(ids);

    if (sortedIds.length === 0) {
        return new Map();
    }

    const rows = await Project.findAll({
        where: { id: { [Op.in]: sortedIds } },
        attributes: ['id'],
        order: [['id', 'ASC']],
        transaction,
        lock: transaction.LOCK.UPDATE
    });

    return new Map(rows.map(row => [Number(row.id), row]));
};

// Convert validated YYYY-MM-DD strings with Oracle TO_DATE to avoid timezone shifts.
const toOracleDateValue = value => (
    value === null ? null : sequelize.fn('TO_DATE', value, 'YYYY-MM-DD')
);

const sameNullableId = (a, b) => (
    (a === null || a === undefined ? null : Number(a)) ===
    (b === null || b === undefined ? null : Number(b))
);

// POST /api/tasks (Admin only)
const createTask = async (req, res, next) => {
    try {
        const employeeId = Number(req.body.employeeId);
        const projectId = Number(req.body.projectId);

        const taskId = await sequelize.transaction(async transaction => {
            const employees = await lockEmployeesByIds([employeeId], transaction);
            const employee = employees.get(employeeId);

            if (!employee || employee.isActive !== 'Y') {
                throw new HttpError(
                    400,
                    'INVALID_EMPLOYEE',
                    'The selected employee does not exist or is inactive.'
                );
            }

            const projects = await lockProjectsByIds([projectId], transaction);

            if (!projects.has(projectId)) {
                throw new HttpError(
                    400,
                    'INVALID_PROJECT',
                    'The selected project does not exist.'
                );
            }

            const now = new Date();

            const task = await Task.create(
                {
                    title: req.body.title,
                    description: req.body.description ?? null,
                    status: req.body.status || 'TODO',
                    dueDate: req.body.dueDate !== undefined
                        ? toOracleDateValue(req.body.dueDate)
                        : null,
                    employeeId,
                    projectId,
                    createdAt: now,
                    updatedAt: now
                },
                { transaction }
            );

            return task.id;
        });

        const createdTask = await Task.findByPk(taskId, {
            include: taskIncludes
        });

        return res.status(201).json({
            success: true,
            message: 'Task created successfully.',
            task: safeTask(createdTask)
        });
    } catch (error) {
        next(error);
    }
};

// GET /api/tasks (Admin: all tasks; User: assigned tasks only)
const getTasks = async (req, res, next) => {
    try {
        const page = Number(req.query.page || 1);
        const limit = Number(req.query.limit || 10);
        const offset = (page - 1) * limit;

        const where = {};

        if (!isAdmin(req.user)) {
            // Users can never override scoping via query parameters.
            where.employeeId = req.user.id;
        } else if (req.query.employeeId) {
            where.employeeId = Number(req.query.employeeId);
        }

        if (req.query.projectId && isAdmin(req.user)) {
            where.projectId = Number(req.query.projectId);
        }

        if (req.query.status) {
            where.status = req.query.status;
        }

        if (req.query.search) {
            const search = req.query.search.trim().toLowerCase();

            // INSTR avoids LIKE wildcard injection and uses bound parameters.
            where[Op.and] = [
                sequelize.where(
                    sequelize.fn(
                        'INSTR',
                        sequelize.fn('LOWER', sequelize.col('Task.TITLE')),
                        search
                    ),
                    { [Op.gt]: 0 }
                )
            ];
        }

        const result = await Task.findAndCountAll({
            where,
            include: taskIncludes,
            order: [['id', 'DESC']],
            limit,
            offset,
            distinct: true
        });

        return res.status(200).json({
            success: true,
            tasks: result.rows.map(safeTask),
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

// GET /api/tasks/:id (Admin: any task; User: assigned task only)
const getTaskById = async (req, res, next) => {
    try {
        const task = await Task.findByPk(Number(req.params.id), {
            include: taskIncludes
        });

        if (
            !task ||
            (!isAdmin(req.user) &&
                Number(task.employeeId) !== Number(req.user.id))
        ) {
            throw new HttpError(
                404,
                'TASK_NOT_FOUND',
                'Task was not found.'
            );
        }

        return res.status(200).json({
            success: true,
            task: safeTask(task)
        });
    } catch (error) {
        next(error);
    }
};

// PUT /api/tasks/:id (Admin only: edit task details and assignments)
const updateTask = async (req, res, next) => {
    try {
        const taskId = Number(req.params.id);
        const requestedEmployeeId = req.body.employeeId !== undefined
            ? Number(req.body.employeeId)
            : undefined;
        const requestedProjectId = req.body.projectId !== undefined
            ? Number(req.body.projectId)
            : undefined;

        for (let attempt = 1; attempt <= MAX_LOCK_RETRIES; attempt++) {
            const outcome = await sequelize.transaction(async transaction => {
                // Peek without lock to determine which related rows to lock first.
                const snapshot = await Task.findByPk(taskId, {
                    attributes: ['id', 'employeeId', 'projectId'],
                    transaction
                });

                if (!snapshot) {
                    throw new HttpError(
                        404,
                        'TASK_NOT_FOUND',
                        'Task was not found.'
                    );
                }

                const employees = await lockEmployeesByIds(
                    [snapshot.employeeId, requestedEmployeeId],
                    transaction
                );

                const projects = await lockProjectsByIds(
                    [snapshot.projectId, requestedProjectId],
                    transaction
                );

                const task = await Task.findByPk(taskId, {
                    transaction,
                    lock: transaction.LOCK.UPDATE
                });

                if (!task) {
                    throw new HttpError(
                        404,
                        'TASK_NOT_FOUND',
                        'Task was not found.'
                    );
                }

                if (
                    !sameNullableId(task.employeeId, snapshot.employeeId) ||
                    !sameNullableId(task.projectId, snapshot.projectId)
                ) {
                    return { retry: true };
                }

                if (requestedEmployeeId !== undefined) {
                    const employee = employees.get(requestedEmployeeId);

                    if (!employee || employee.isActive !== 'Y') {
                        throw new HttpError(
                            400,
                            'INVALID_EMPLOYEE',
                            'The selected employee does not exist or is inactive.'
                        );
                    }

                    task.employeeId = requestedEmployeeId;
                }

                if (requestedProjectId !== undefined) {
                    if (!projects.has(requestedProjectId)) {
                        throw new HttpError(
                            400,
                            'INVALID_PROJECT',
                            'The selected project does not exist.'
                        );
                    }

                    task.projectId = requestedProjectId;
                }

                if (req.body.title !== undefined) {
                    task.title = req.body.title;
                }

                if (req.body.description !== undefined) {
                    task.description = req.body.description;
                }

                if (req.body.status !== undefined) {
                    task.status = req.body.status;
                }

                if (req.body.dueDate !== undefined) {
                    task.dueDate = toOracleDateValue(req.body.dueDate);
                }

                task.updatedAt = new Date();
                await task.save({ transaction });

                return { retry: false };
            });

            if (!outcome.retry) {
                const updatedTask = await Task.findByPk(taskId, {
                    include: taskIncludes
                });

                return res.status(200).json({
                    success: true,
                    message: 'Task updated successfully.',
                    task: safeTask(updatedTask)
                });
            }
        }

        throw new HttpError(
            409,
            'CONCURRENT_MODIFICATION',
            'Task assignment changed during update. Please retry.'
        );
    } catch (error) {
        next(error);
    }
};

// PATCH /api/tasks/:id/status (Admin: any task; User: assigned task only)
const updateTaskStatus = async (req, res, next) => {
    try {
        const taskId = Number(req.params.id);

        for (let attempt = 1; attempt <= MAX_LOCK_RETRIES; attempt++) {
            const outcome = await sequelize.transaction(async transaction => {
                // Peek without lock so Employee -> Project -> Task locks serialize with deletion checks.
                const snapshot = await Task.findByPk(taskId, {
                    attributes: ['id', 'employeeId', 'projectId'],
                    transaction
                });

                if (
                    !snapshot ||
                    (!isAdmin(req.user) &&
                        Number(snapshot.employeeId) !== Number(req.user.id))
                ) {
                    throw new HttpError(
                        404,
                        'TASK_NOT_FOUND',
                        'Task was not found.'
                    );
                }

                await lockEmployeesByIds([snapshot.employeeId], transaction);
                await lockProjectsByIds([snapshot.projectId], transaction);

                const task = await Task.findByPk(taskId, {
                    transaction,
                    lock: transaction.LOCK.UPDATE
                });

                if (!task) {
                    throw new HttpError(
                        404,
                        'TASK_NOT_FOUND',
                        'Task was not found.'
                    );
                }

                if (
                    !sameNullableId(task.employeeId, snapshot.employeeId) ||
                    !sameNullableId(task.projectId, snapshot.projectId)
                ) {
                    return { retry: true };
                }

                if (
                    !isAdmin(req.user) &&
                    Number(task.employeeId) !== Number(req.user.id)
                ) {
                    throw new HttpError(
                        404,
                        'TASK_NOT_FOUND',
                        'Task was not found.'
                    );
                }

                task.status = req.body.status;
                task.updatedAt = new Date();
                await task.save({ transaction });

                return { retry: false };
            });

            if (!outcome.retry) {
                const updatedTask = await Task.findByPk(taskId, {
                    include: taskIncludes
                });

                return res.status(200).json({
                    success: true,
                    message: 'Task status updated successfully.',
                    task: safeTask(updatedTask)
                });
            }
        }

        throw new HttpError(
            409,
            'CONCURRENT_MODIFICATION',
            'Task assignment changed during status update. Please retry.'
        );
    } catch (error) {
        next(error);
    }
};

// DELETE /api/tasks/:id (Admin only)
const deleteTask = async (req, res, next) => {
    try {
        const taskId = Number(req.params.id);

        await sequelize.transaction(async transaction => {
            const task = await Task.findByPk(taskId, {
                transaction,
                lock: transaction.LOCK.UPDATE
            });

            if (!task) {
                throw new HttpError(
                    404,
                    'TASK_NOT_FOUND',
                    'Task was not found.'
                );
            }

            await task.destroy({ transaction });
        });

        return res.status(200).json({
            success: true,
            message: 'Task deleted successfully.',
            deletedTaskId: taskId,
            note: 'Associated task comments are deleted through the database cascade constraint.'
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    createTask,
    getTasks,
    getTaskById,
    updateTask,
    updateTaskStatus,
    deleteTask
};
