import type { RequestHandler } from 'express';
import { HttpError } from '../utils/http-error.js';

export const requireRole = (...roles: string[]): RequestHandler => (req, _res, next) => {
    if (!req.user) {
        next(new HttpError(401, 'User is not authenticated.'));
        return;
    }

    const userRoleName = req.user.role.toLowerCase();

    if (!roles.some((role) => role.toLowerCase() === userRoleName)) {
        next(new HttpError(403, 'Access denied.'));
        return;
    }

    next();
};

export const requireOwner = requireRole('owner');
