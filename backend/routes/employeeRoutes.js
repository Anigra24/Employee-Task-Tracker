const express = require('express');

const {
    createEmployee,
    getEmployees,
    deleteEmployee
} = require('../controllers/employeeController');

const authenticate = require('../middleware/authMiddleware');
const allowRoles = require('../middleware/roleMiddleware');

const {
    createEmployeeRules,
    employeeIdRules,
    listEmployeeRules
} = require('../validators/employeeValidators');

const router = express.Router();

router.use(authenticate);
router.use(allowRoles('ADMIN'));

router.post(
    '/',
    createEmployeeRules,
    createEmployee
);

router.get(
    '/',
    listEmployeeRules,
    getEmployees
);

router.delete(
    '/:id',
    employeeIdRules,
    deleteEmployee
);

module.exports = router;