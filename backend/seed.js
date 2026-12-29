require('dotenv').config();

const bcrypt = require('bcrypt');

const {
    sequelize,
    Employee,
    Project,
    Task,
    TaskComment
} = require('./models');

async function seedDatabase() {
    let transaction;

    try {
        if (process.env.NODE_ENV === 'production') {
            throw new Error(
                'Database seeding is disabled in production.'
            );
        }

        await sequelize.authenticate();

        console.log('Oracle connection established.');

        const adminPassword =
            process.env.SEED_ADMIN_PASSWORD || 'Admin@123';

        const userPassword =
            process.env.SEED_USER_PASSWORD || 'User@123';

        if (
            adminPassword.length < 8 ||
            userPassword.length < 8
        ) {
            throw new Error(
                'Seed passwords must contain at least 8 characters.'
            );
        }

        const adminPasswordHash = await bcrypt.hash(
            adminPassword,
            12
        );

        const userPasswordHash = await bcrypt.hash(
            userPassword,
            12
        );

        transaction = await sequelize.transaction();

        // Employees
        const [admin] = await Employee.findOrCreate({
            where: {
                email: 'admin@tracker.local'
            },
            defaults: {
                name: 'Admin User',
                email: 'admin@tracker.local',
                passwordHash: adminPasswordHash,
                role: 'ADMIN',
                isActive: 'Y'
            },
            transaction
        });

        const [user1] = await Employee.findOrCreate({
            where: {
                email: 'rahul@tracker.local'
            },
            defaults: {
                name: 'Rahul Sharma',
                email: 'rahul@tracker.local',
                passwordHash: userPasswordHash,
                role: 'USER',
                isActive: 'Y'
            },
            transaction
        });

        const [user2] = await Employee.findOrCreate({
            where: {
                email: 'priya@tracker.local'
            },
            defaults: {
                name: 'Priya Verma',
                email: 'priya@tracker.local',
                passwordHash: userPasswordHash,
                role: 'USER',
                isActive: 'Y'
            },
            transaction
        });

        // Projects
        const [project1] = await Project.findOrCreate({
            where: {
                name: 'Employee Portal'
            },
            defaults: {
                name: 'Employee Portal',
                description: 'Internal employee management portal',
                status: 'ACTIVE',
                managerId: admin.id
            },
            transaction
        });

        const [project2] = await Project.findOrCreate({
            where: {
                name: 'Task Automation System'
            },
            defaults: {
                name: 'Task Automation System',
                description: 'Task assignment and workflow automation',
                status: 'ACTIVE',
                managerId: admin.id
            },
            transaction
        });

        // Tasks
        const taskData = [
            {
                title: 'Create login page',
                description: 'Develop the employee login interface',
                status: 'DONE',
                dueDate: '2026-12-30',
                employeeId: user1.id,
                projectId: project1.id
            },
            {
                title: 'Develop dashboard',
                description: 'Create dashboard summary cards',
                status: 'IN_PROGRESS',
                dueDate: '2027-01-05',
                employeeId: user1.id,
                projectId: project1.id
            },
            {
                title: 'Create employee API',
                description: 'Implement employee management APIs',
                status: 'TODO',
                dueDate: '2027-01-08',
                employeeId: user2.id,
                projectId: project1.id
            },
            {
                title: 'Implement task filtering',
                description: 'Add status and title filtering',
                status: 'IN_PROGRESS',
                dueDate: '2027-01-10',
                employeeId: user2.id,
                projectId: project2.id
            },
            {
                title: 'Prepare API documentation',
                description: 'Document application endpoints',
                status: 'TODO',
                dueDate: '2027-01-12',
                employeeId: user1.id,
                projectId: project2.id
            }
        ];

        const createdTasks = [];

        for (const data of taskData) {
            const [task] = await Task.findOrCreate({
                where: {
                    title: data.title
                },
                defaults: data,
                transaction
            });

            createdTasks.push(task);
        }

        // Comments
        const commentData = [
            {
                taskId: createdTasks[0].id,
                employeeId: user1.id,
                commenterName: user1.name,
                commentText: 'Login page completed successfully.'
            },
            {
                taskId: createdTasks[1].id,
                employeeId: user1.id,
                commenterName: user1.name,
                commentText: 'Dashboard layout is currently in progress.'
            },
            {
                taskId: createdTasks[2].id,
                employeeId: user2.id,
                commenterName: user2.name,
                commentText: 'Starting employee API implementation.'
            },
            {
                taskId: createdTasks[3].id,
                employeeId: user2.id,
                commenterName: user2.name,
                commentText: 'Status filtering logic is being implemented.'
            }
        ];

        for (const data of commentData) {
            await TaskComment.findOrCreate({
                where: {
                    taskId: data.taskId,
                    commentText: data.commentText
                },
                defaults: data,
                transaction
            });
        }

        await transaction.commit();

        console.log('\n========== SEED COMPLETED ==========');
        console.log('Employees:', await Employee.count());
        console.log('Projects:', await Project.count());
        console.log('Tasks:', await Task.count());
        console.log('Comments:', await TaskComment.count());

        console.log('\nSeed accounts:');
        console.log('Admin: admin@tracker.local');

        console.log('User 1: rahul@tracker.local');
        console.log('User 2: priya@tracker.local');

        if (
            !process.env.SEED_ADMIN_PASSWORD &&
            !process.env.SEED_USER_PASSWORD
        ) {
            console.log('\nDevelopment default passwords:');
            console.log('Admin: Admin@123');
            console.log('Users: User@123');
        }

    } catch (error) {
        if (transaction && !transaction.finished) {
            await transaction.rollback();
        }

        console.error('Seeding failed:', error.message);
        process.exitCode = 1;

    } finally {
        await sequelize.close();
    }
}

seedDatabase();