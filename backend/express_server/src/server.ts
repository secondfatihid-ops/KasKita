import app from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { env } from './config/env.js';
import { categoryService } from './modules/categories/category.service.js';

const startServer = async (): Promise<void> => {
    await connectDatabase();
    await categoryService.ensureDefaultTypes();
    const server = app.listen(env.port, env.ip, () => {
        console.log(`KasKita API listening on ${env.ip}:${env.port}`);
    });

    const shutdown = (signal: string): void => {
        server.close((error) => {
            if (error) {
                console.error(`Failed to close HTTP server after ${signal}:`, error);
                process.exitCode = 1;
            }

            void disconnectDatabase().catch((disconnectError: unknown) => {
                console.error('Failed to disconnect Prisma:', disconnectError);
                process.exitCode = 1;
            });
        });
    };

    process.once('SIGINT', () => shutdown('SIGINT'));
    process.once('SIGTERM', () => shutdown('SIGTERM'));
};

void startServer().catch((error: unknown) => {
    console.error('Failed to start KasKita API:', error);
    process.exitCode = 1;
});
