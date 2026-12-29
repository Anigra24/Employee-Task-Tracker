const {
    sequelize,
    Employee,
    Task,
    TaskComment
} = require('../models');
const { HttpError } = require('../middleware/errorHandler');

const isAdmin = user => user.role === 'ADMIN';

const safeComment = comment => ({
    id: comment.id,
    taskId: comment.taskId,
    employeeId: comment.employeeId,
    commenterName: comment.commenterName,
    commentText: comment.commentText,
    createdAt: comment.createdAt
});

const findAccessibleTask = async (taskId, user, transaction = null) => {
    const options = transaction
        ? { transaction, lock: transaction.LOCK.UPDATE }
        : {};

    const task = await Task.findByPk(taskId, options);

    if (!task) {
        return null;
    }

    if (
        !isAdmin(user) &&
        Number(task.employeeId) !== Number(user.id)
    ) {
        return null;
    }

    return task;
};

// GET /api/tasks/:taskId/comments
// Admin: any task; User: assigned task only
const getComments = async (req, res, next) => {
    try {
        const taskId = Number(req.params.taskId);
        const task = await findAccessibleTask(taskId, req.user);

        if (!task) {
            throw new HttpError(
                404,
                'TASK_NOT_FOUND',
                'Task was not found.'
            );
        }

        const page = Number(req.query.page || 1);
        const limit = Number(req.query.limit || 20);
        const offset = (page - 1) * limit;

        const result = await TaskComment.findAndCountAll({
            where: { taskId },
            order: [
                ['createdAt', 'ASC'],
                ['id', 'ASC']
            ],
            limit,
            offset
        });

        return res.status(200).json({
            success: true,
            comments: result.rows.map(safeComment),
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

// POST /api/tasks/:taskId/comments
// Admin: any task; User: assigned task only
const createComment = async (req, res, next) => {
    try {
        const taskId = Number(req.params.taskId);

        const comment = await sequelize.transaction(async transaction => {
            // Lock Employee before Task to preserve global lock ordering.
            // Commenter identity always comes from the authenticated employee.
            const employee = await Employee.findOne({
                where: {
                    id: req.user.id,
                    isActive: 'Y'
                },
                attributes: ['id', 'name'],
                transaction,
                lock: transaction.LOCK.UPDATE
            });

            if (!employee) {
                throw new HttpError(
                    401,
                    'ACCOUNT_INACTIVE',
                    'Your employee account is no longer active.'
                );
            }

            const task = await findAccessibleTask(
                taskId,
                req.user,
                transaction
            );

            if (!task) {
                throw new HttpError(
                    404,
                    'TASK_NOT_FOUND',
                    'Task was not found.'
                );
            }

            return TaskComment.create(
                {
                    taskId,
                    employeeId: employee.id,
                    commenterName: employee.name,
                    commentText: req.body.commentText,
                    createdAt: new Date()
                },
                { transaction }
            );
        });

        return res.status(201).json({
            success: true,
            message: 'Comment added successfully.',
            comment: safeComment(comment)
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getComments,
    createComment
};
