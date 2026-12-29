const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');

const authRoutes = require('./routes/authRoutes');
const employeeRoutes = require('./routes/employeeRoutes');
const projectRoutes = require('./routes/projectRoutes');
const commentRoutes = require('./routes/commentRoutes');
const taskRoutes = require('./routes/taskRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');

const notFound = require('./middleware/notFound');
const { errorHandler, HttpError } = require('./middleware/errorHandler');

const app = express();

const getAllowedOrigins = () => (process.env.CLIENT_URL || '')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);

app.disable('x-powered-by');

app.set(
    'trust proxy',
    process.env.TRUST_PROXY === 'true' ? 1 : false
);

app.use(helmet());

app.use(cors({
    origin(origin, callback) {
        const allowedOrigins = getAllowedOrigins();

        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        return callback(
            new HttpError(
                403,
                'ORIGIN_NOT_ALLOWED',
                'Request origin is not allowed.'
            )
        );
    },
    credentials: true,
    methods: [
        'GET',
        'POST',
        'PUT',
        'PATCH',
        'DELETE',
        'OPTIONS'
    ],
    allowedHeaders: [
        'Content-Type',
        'Authorization'
    ]
}));

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));
app.use(cookieParser());

app.use(morgan(
    process.env.NODE_ENV === 'production' ? 'combined' : 'dev'
));

app.get('/api/health', (req, res) => {
    return res.status(200).json({
        success: true,
        message: 'Employee Task Tracker API is running.',
        timestamp: new Date().toISOString()
    });
});

// Phase 3: Authentication
app.use('/api/auth', authRoutes);

// Phase 4: Employee management
app.use('/api/employees', employeeRoutes);

// Phase 5: Project management
app.use('/api/projects', projectRoutes);

// Phase 6 and 7: Tasks and comments
app.use('/api/tasks', commentRoutes);
app.use('/api/tasks', taskRoutes);

// Phase 8: Role-based dashboards
app.use('/api/dashboard', dashboardRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
