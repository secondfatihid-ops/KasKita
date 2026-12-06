import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import type {} from './types/express.js';

import { env } from './config/env.js';
import { errorHandler } from './middlewares/error.middleware.js';
import authRoutes from './modules/auth/auth.routes.js';
import categoryRoutes from './modules/categories/category.routes.js';
import transactionRoutes from './modules/transactions/transaction.routes.js';
import userRoutes from './modules/users/user.routes.js';
import { HttpError } from './utils/http-error.js';

const app = express();

app.disable('x-powered-by');
app.use(helmet());
app.use(
    cors({
        origin: (origin, callback) => {
            if (!origin || env.corsOrigins.includes(origin)) {
                callback(null, true);
                return;
            }

            callback(new HttpError(403, 'This origin is not allowed.'));
        }
    })
);
app.use(express.json({ limit: '32kb' }));

app.get('/', (_req, res) => {
    res.status(200).json({
        success: true,
        message: 'Welcome to KasKita API - MSME Financial Recording Service',
        version: '1.0.0'
    });
});

app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/users', userRoutes);

app.use((_req, res) => {
    res.status(404).json({ success: false, message: 'Endpoint not found.' });
});

app.use(errorHandler);

export default app;
