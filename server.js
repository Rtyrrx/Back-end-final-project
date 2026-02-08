require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { connectDB, closeDB } = require('./config');
const { authRoutes, productRoutes, reviewRoutes, orderRoutes } = require('./routes');
const {
    errorHandler,
    notFound,
    requestLogger,
    securityHeaders,
    rateLimiter
} = require('./middleware');

const app = express();

app.use(securityHeaders);

app.use(cors({
    origin: process.env.CORS_ORIGIN || '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

if (process.env.NODE_ENV === 'development') {
    app.use(requestLogger);
}

app.use(rateLimiter(10000, 15 * 60 * 1000));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve static files from public directory
app.use(express.static('public'));

app.get('/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Server is healthy',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV
    });
});

app.get('/api', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Welcome to Product Reviews API',
        version: '1.0.0',
        documentation: '/api/docs',
        endpoints: {
            auth: {
                register: 'POST /api/auth/register',
                login: 'POST /api/auth/login',
                profile: 'GET /api/auth/me',
                updateProfile: 'PUT /api/auth/me',
                changePassword: 'PUT /api/auth/change-password',
                getAllUsers: 'GET /api/auth/users (Admin)',
                deleteUser: 'DELETE /api/auth/users/:id (Admin)'
            },
            products: {
                getAll: 'GET /api/products',
                getOne: 'GET /api/products/:id',
                create: 'POST /api/products (Admin)',
                update: 'PUT /api/products/:id (Admin)',
                delete: 'DELETE /api/products/:id (Admin)',
                topRated: 'GET /api/products/top-rated',
                byCategory: 'GET /api/products/category/:category',
                stats: 'GET /api/products/stats (Admin)'
            },
            reviews: {
                getAll: 'GET /api/reviews',
                getProductReviews: 'GET /api/products/:productId/reviews',
                getOne: 'GET /api/reviews/:id',
                create: 'POST /api/products/:productId/reviews (Auth)',
                update: 'PUT /api/reviews/:id (Owner/Admin)',
                delete: 'DELETE /api/reviews/:id (Owner/Admin)',
                myReviews: 'GET /api/reviews/my-reviews (Auth)',
                voteHelpful: 'PUT /api/reviews/:id/helpful (Auth)'
            },
            orders: {
                create: 'POST /api/orders (Auth)',
                getAll: 'GET /api/orders (Admin)',
                myOrders: 'GET /api/orders/my-orders (Auth)',
                getOne: 'GET /api/orders/:id (Auth)',
                updateStatus: 'PUT /api/orders/:id (Admin)',
                delete: 'DELETE /api/orders/:id (Admin)'
            }
        }
    });
});

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/orders', orderRoutes);

app.use(notFound);

app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        await connectDB();

        const server = app.listen(PORT, () => {
            console.log('='.repeat(60));
            console.log(`Server running in ${process.env.NODE_ENV} mode`);
            console.log(`API available at http://localhost:${PORT}/api`);
            console.log(`Health check at http://localhost:${PORT}/health`);
            console.log('='.repeat(60));
        });

        process.on('unhandledRejection', (err, promise) => {
            console.error(`❌ Unhandled Rejection: ${err.message}`);
            server.close(async () => {
                await closeDB();
                process.exit(1);
            });
        });

        process.on('uncaughtException', (err) => {
            console.error(`❌ Uncaught Exception: ${err.message}`);
            server.close(async () => {
                await closeDB();
                process.exit(1);
            });
        });

        process.on('SIGTERM', () => {
            console.log('SIGTERM received. Shutting down gracefully...');
            server.close(async () => {
                await closeDB();
                process.exit(0);
            });
        });

        process.on('SIGINT', () => {
            console.log('SIGINT received. Shutting down gracefully...');
            server.close(async () => {
                await closeDB();
                process.exit(0);
            });
        });

    } catch (error) {
        console.error(`Failed to start server: ${error.message}`);
        process.exit(1);
    }
};

startServer();

module.exports = app; 
