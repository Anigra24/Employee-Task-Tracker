const express = require('express');

const {
    createProject,
    getProjects,
    getProjectById,
    updateProject,
    deleteProject
} = require('../controllers/projectController');

const authenticate = require('../middleware/authMiddleware');
const allowRoles = require('../middleware/roleMiddleware');

const {
    createProjectValidation,
    updateProjectValidation,
    projectIdRules,
    listProjectRules
} = require('../validators/projectValidators');

const router = express.Router();

router.use(authenticate);
router.use(allowRoles('ADMIN'));

// Create project
router.post(
    '/',
    createProjectValidation,
    createProject
);

// List, search and filter projects
router.get(
    '/',
    listProjectRules,
    getProjects
);

// Get project details and task summary
router.get(
    '/:id',
    projectIdRules,
    getProjectById
);

// Update project
router.put(
    '/:id',
    projectIdRules,
    updateProjectValidation,
    updateProject
);

// Delete project with active-task protection
router.delete(
    '/:id',
    projectIdRules,
    deleteProject
);

module.exports = router;