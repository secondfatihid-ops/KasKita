import type { ErrorRequestHandler } from 'express';
import multer from 'multer';
import { Prisma } from '@prisma/client';

import { HttpError } from '../utils/http-error.js';

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
    if (res.headersSent) {
        return;
    }

    if (error instanceof HttpError) {
        res.status(error.statusCode).json({ success: false, message: error.message });
        return;
    }

    if (error instanceof multer.MulterError) {
        const statusCode = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
        res.status(statusCode).json({
            success: false,
            message:
                statusCode === 413
                    ? 'Receipt size must not exceed 2 MB.'
                    : 'Invalid receipt upload.'
        });
        return;
    }

    if (
        typeof error === 'object' &&
        error !== null &&
        'status' in error &&
        typeof error.status === 'number' &&
        error.status >= 400 &&
        error.status < 500
    ) {
        const statusCode = error.status;
        const message =
            statusCode === 413
                ? 'Request size is too large.'
                : statusCode === 400
                  ? 'Invalid request.'
                  : 'Request rejected.';
        res.status(statusCode).json({ success: false, message });
        return;
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
            res.status(409).json({ success: false, message: 'A record with that value already exists.' });
            return;
        }

        if (error.code === 'P2025') {
            res.status(404).json({ success: false, message: 'Record not found.' });
            return;
        }

        if (error.code === 'P2003') {
            res.status(409).json({
                success: false,
                message: 'This record is still in use and cannot be deleted.'
            });
            return;
        }

        if (error.code === 'P2034') {
            res.status(409).json({
                success: false,
                message: 'This record changed concurrently. Please try again.'
            });
            return;
        }
    }

    console.error('Unhandled API error:', error);
    res.status(500).json({
        success: false,
        message: 'An internal server error occurred.'
    });
};
