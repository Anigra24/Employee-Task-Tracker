const { Op } = require('sequelize');

const {
    sequelize,
    Project,
    Employee,
    Task
} = require('../models');
const { HttpError } = require('../middleware/errorHandler');

const safeManager = manager => {
    if (!manager) {
        return null;
    }

    return {
        id: manager.id,
        name: manager.name,
        email: manager.email,
        role: manager.role
    };
};

const safeProject = project => ({
    id: project.id,
    name: project.name,
    description: project.description,
    status: project.status,
    managerId: project.managerId,
    manager: safeManager(project.manager),
    createdAt: project.createdAt,
    updatedAt: project.updatedAt
});

const projectIncludes = [
    {
        model: Employee,
        as: 'manager',
        attributes: ['id', 'name', 'email', 'role'],
        required: false
    }
];

// Lock manager row in Employee -> Project order to coordinate with concurrent employee deletion.
const validateAndLockManager = async (managerId, transaction) => {
    if (managerId === null || managerId === undefined) {
        return null;
    }

    const manager = await Employee.findByPk(managerId, {
        attributes: ['id', 'isActive'],
        transaction,
        lock: transaction.LOCK.UPDATE
    });

    if (!manager || manager.isActive !== 'Y') {
        throw new HttpError(
            400,
            'INVALID_PROJECT_MANAGER',
            'The selected manager does not exist or is inactive.'
        );
    }

    return manager.id;
};

// POST /api/projects
const createProject = async (req, res, next) => {
    try {
        const { name, description, status, managerId } = req.body;

        const projectId = await sequelize.transaction(async transaction => {
            const validatedManagerId = managerId !== undefined && managerId !== null
                ? await validateAndLockManager(Number(managerId), transaction)
                : null;

            const now = new Date();

            const project = await Project.create(
                {
                    name,
                    description: description ?? null,
                    status: status || 'ACTIVE',
                    managerId: validatedManagerId,
                    createdAt: now,
                    updatedAt: now
                },
                { transaction }
            );

            return project.id;
        });

        const createdProject = await Project.findByPk(projectId, {
            include: projectIncludes
        });

        return res.status(201).json({
            success: true,
            message: 'Project created successfully.',
            project: safeProject(createdProject)
        });
    } catch (error) {
        next(error);
    }
};

// GET /api/projects
const getProjects = async (req, res, next) => {
    try {
        const page = Number(req.query.page || 1);
        const limit = Number(req.query.limit || 10);
        const offset = (page - 1) * limit;

        const where = {};

        if (req.query.status) {
            where.status = req.query.status;
        }

        if (req.query.managerId) {
            where.managerId = Number(req.query.managerId);
        }

        if (req.query.search) {
            const search = req.query.search.trim().toLowerCase();

            // INSTR avoids LIKE wildcard injection and uses bound parameters.
            where[Op.or] = [
                sequelize.where(
                    sequelize.fn(
                        'INSTR',
                        sequelize.fn('LOWER', sequelize.col('Project.NAME')),
                        search
                    ),
                    { [Op.gt]: 0 }
                ),
                sequelize.where(
                    sequelize.fn(
                        'INSTR',
                        sequelize.fn('LOWER', sequelize.col('Project.DESCRIPTION')),
                        search
                    ),
                    { [Op.gt]: 0 }
                )
            ];
        }

        const result = await Project.findAndCountAll({
            where,
            include: projectIncludes,
            order: [['id', 'ASC']],
            limit,
            offset
        });

        return res.status(200).json({
            success: true,
            projects: result.rows.map(safeProject),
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

// GET /api/projects/:id
const getProjectById = async (req, res, next) => {
    try {
        const projectId = Number(req.params.id);

        const [project, statusRows] = await Promise.all([
            Project.findByPk(projectId, { include: projectIncludes }),
            Task.findAll({
                attributes: [
                    'status',
                    [sequelize.fn('COUNT', sequelize.col('ID')), 'taskCount']
                ],
                where: { projectId },
                group: [sequelize.col('STATUS')],
                raw: true
            })
        ]);

        if (!project) {
            throw new HttpError(
                404,
                'PROJECT_NOT_FOUND',
                'Project was not found.'
            );
        }

        let total = 0;
        let active = 0;

        for (const row of statusRows) {
            const count = Number(row.taskCount || 0);
            total += count;

            if (row.status === 'TODO' || row.status === 'IN_PROGRESS') {
                active += count;
            }
        }

        return res.status(200).json({
            success: true,
            project: safeProject(project),
            taskSummary: {
                total,
                active,
                completed: total - active
            }
        });
    } catch (error) {
        next(error);
    }
};

// PUT /api/projects/:id
const updateProject = async (req, res, next) => {
    try {
        const projectId = Number(req.params.id);
        const { name, description, status, managerId } = req.body;

        await sequelize.transaction(async transaction => {
            // Acquire Employee lock before Project lock to preserve global lock ordering.
            let validatedManagerId;
            if (managerId !== undefined) {
                validatedManagerId = await validateAndLockManager(
                    managerId === null ? null : Number(managerId),
                    transaction
                );
            }

            const project = await Project.findByPk(projectId, {
                transaction,
                lock: transaction.LOCK.UPDATE
            });

            if (!project) {
                throw new HttpError(
                    404,
                    'PROJECT_NOT_FOUND',
                    'Project was not found.'
                );
            }

            if (managerId !== undefined) {
                project.managerId = validatedManagerId;
            }

            if (name !== undefined) {
                project.name = name;
            }

            if (description !== undefined) {
                project.description = description;
            }

            if (status !== undefined) {
                project.status = status;
            }

            project.updatedAt = new Date();
            await project.save({ transaction });
        });

        const updatedProject = await Project.findByPk(projectId, {
            include: projectIncludes
        });

        return res.status(200).json({
            success: true,
            message: 'Project updated successfully.',
            project: safeProject(updatedProject)
        });
    } catch (error) {
        next(error);
    }
};

// DELETE /api/projects/:id
const deleteProject = async (req, res, next) => {
    try {
        const projectId = Number(req.params.id);

        await sequelize.transaction(async transaction => {
            const project = await Project.findByPk(projectId, {
                transaction,
                lock: transaction.LOCK.UPDATE
            });

            if (!project) {
                throw new HttpError(
                    404,
                    'PROJECT_NOT_FOUND',
                    'Project was not found.'
                );
            }

            const activeTaskCount = await Task.count({
                where: {
                    projectId,
                    status: {
                        [Op.in]: ['TODO', 'IN_PROGRESS']
                    }
                },
                transaction
            });

            if (activeTaskCount > 0) {
                throw new HttpError(
                    409,
                    'PROJECT_HAS_ACTIVE_TASKS',
                    'Project cannot be deleted while active tasks exist.',
                    { activeTaskCount }
                );
            }

            await project.destroy({ transaction });
        });

        return res.status(200).json({
            success: true,
            message: 'Project deleted successfully.',
            deletedProjectId: projectId,
            note: 'Completed tasks are retained and detached from the deleted project.'
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    createProject,
    getProjects,
    getProjectById,
    updateProject,
    deleteProject
};
