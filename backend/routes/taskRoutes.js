const express = require('express');

const {
    createTask,
    getTasks,
    getTaskById,
    updateTask,
    updateTaskStatus,
    deleteTask
} = require('../controllers/taskController');

const authenticate = require('../middleware/authMiddleware');
const allowRoles = require('../middleware/roleMiddleware');

const {
    taskIdRules,
    listTaskRules,
    createTaskValidation,
    updateTaskValidation,
    statusUpdateValidation
} = require('../validators/taskValidators');

const router = express.Router();

router.use(authenticate);

// Admin creates tasks.
router.post(
    '/',
    allowRoles('ADMIN'),
    createTaskValidation,
    createTask
);

// Admin sees all tasks; Users see their assigned tasks.
router.get(
    '/',
    listTaskRules,
    getTasks
);

// Admin sees any task; Users see assigned tasks only.
router.get(
    '/:id',
    taskIdRules,
    getTaskById
);

// Admin edits task details and assignments.
router.put(
    '/:id',
    allowRoles('ADMIN'),
    taskIdRules,
    updateTaskValidation,
    updateTask
);

// Admin or assigned User updates status only.
router.patch(
    '/:id/status',
    taskIdRules,
    statusUpdateValidation,
    updateTaskStatus
);

// Admin deletes tasks.
router.delete(
    '/:id',
    allowRoles('ADMIN'),
    taskIdRules,
    deleteTask
);

module.exports = router;