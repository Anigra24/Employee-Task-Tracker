const { sequelize, Employee, Project, Task } = require('../models');

const TASK_STATUSES = ['TODO', 'IN_PROGRESS', 'DONE'];

const toNumber = value => Number(value || 0);

const getStatusCounts = async where => {
    const rows = await Task.findAll({
        attributes: [
            'status',
            [sequelize.fn('COUNT', sequelize.col('ID')), 'taskCount']
        ],
        where,
        group: [sequelize.col('STATUS')],
        raw: true
    });

    const counts = {
        TODO: 0,
        IN_PROGRESS: 0,
        DONE: 0
    };

    for (const row of rows) {
        if (TASK_STATUSES.includes(row.status)) {
            counts[row.status] = toNumber(row.taskCount);
        }
    }

    return counts;
};

const getTaskDistribution = async (attribute, columnName) => {
    const rows = await Task.findAll({
        attributes: [
            attribute,
            [sequelize.fn('COUNT', sequelize.col('ID')), 'taskCount']
        ],
        group: [sequelize.col(columnName)],
        raw: true
    });

    return rows.map(row => ({
        id: row[attribute] === null || row[attribute] === undefined
            ? null
            : toNumber(row[attribute]),
        taskCount: toNumber(row.taskCount)
    }));
};

// GET /api/dashboard (Admin dashboard)
const getAdminDashboard = async (req, res, next) => {
    try {
        const [
            statusCounts,
            totalEmployees,
            activeEmployees,
            totalProjects,
            activeProjects,
            employeeTaskCounts,
            projectTaskCounts,
            employees,
            projects
        ] = await Promise.all([
            getStatusCounts({}),
            Employee.count(),
            Employee.count({ where: { isActive: 'Y' } }),
            Project.count(),
            Project.count({ where: { status: 'ACTIVE' } }),
            getTaskDistribution('employeeId', 'EMPLOYEE_ID'),
            getTaskDistribution('projectId', 'PROJECT_ID'),
            Employee.findAll({
                attributes: ['id', 'name', 'email', 'role', 'isActive'],
                order: [['name', 'ASC']],
                raw: true
            }),
            Project.findAll({
                attributes: ['id', 'name', 'status'],
                order: [['name', 'ASC']],
                raw: true
            })
        ]);

        const totalTasks =
            statusCounts.TODO +
            statusCounts.IN_PROGRESS +
            statusCounts.DONE;

        const employeeCounts = new Map(
            employeeTaskCounts.map(item => [item.id, item.taskCount])
        );

        const projectCounts = new Map(
            projectTaskCounts.map(item => [item.id, item.taskCount])
        );

        const employeeSummary = employees.map(employee => {
            const id = toNumber(employee.id);
            return {
                id,
                name: employee.name,
                email: employee.email,
                role: employee.role,
                isActive: employee.isActive,
                taskCount: employeeCounts.get(id) || 0
            };
        });

        const projectSummary = projects.map(project => {
            const id = toNumber(project.id);
            return {
                id,
                name: project.name,
                status: project.status,
                taskCount: projectCounts.get(id) || 0
            };
        });

        return res.status(200).json({
            success: true,
            dashboard: {
                role: 'ADMIN',
                summary: {
                    tasks: {
                        total: totalTasks,
                        todo: statusCounts.TODO,
                        inProgress: statusCounts.IN_PROGRESS,
                        done: statusCounts.DONE,
                        unassigned: employeeCounts.get(null) || 0,
                        withoutProject: projectCounts.get(null) || 0
                    },
                    employees: {
                        total: toNumber(totalEmployees),
                        active: toNumber(activeEmployees),
                        inactive: toNumber(totalEmployees) - toNumber(activeEmployees)
                    },
                    projects: {
                        total: toNumber(totalProjects),
                        active: toNumber(activeProjects)
                    }
                },
                employeeTaskSummary: employeeSummary,
                projectTaskSummary: projectSummary
            }
        });
    } catch (error) {
        next(error);
    }
};

// GET /api/dashboard (User dashboard)
const getUserDashboard = async (req, res, next) => {
    try {
        const where = { employeeId: req.user.id };
        const statusCounts = await getStatusCounts(where);

        const totalTasks =
            statusCounts.TODO +
            statusCounts.IN_PROGRESS +
            statusCounts.DONE;

        return res.status(200).json({
            success: true,
            dashboard: {
                role: 'USER',
                summary: {
                    tasks: {
                        total: totalTasks,
                        todo: statusCounts.TODO,
                        inProgress: statusCounts.IN_PROGRESS,
                        done: statusCounts.DONE
                    }
                }
            }
        });
    } catch (error) {
        next(error);
    }
};

// Route handler selects dashboard using the authenticated employee's role.
const getDashboard = async (req, res, next) => {
    if (req.user.role === 'ADMIN') {
        return getAdminDashboard(req, res, next);
    }

    return getUserDashboard(req, res, next);
};

module.exports = {
    getDashboard
};
