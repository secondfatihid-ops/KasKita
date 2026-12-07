import type { RequestHandler } from 'express';

import { userService } from './user.service.js';
import { parseCreateUser, parseUpdateUser } from './user.dto.js';
import { HttpError } from '../../utils/http-error.js';
import { parseId } from '../../utils/validation.js';
import { sendSuccess } from '../../utils/response.js';

export const getUsers: RequestHandler = async (req, res) => {
    if (!req.user) {
        throw new HttpError(401, 'User is not authenticated.');
    }

    sendSuccess(
        res,
        200,
        'Users retrieved successfully.',
        await userService.getAll(req.user.id)
    );
};

export const getUser: RequestHandler = async (req, res) => {
    if (!req.user) {
        throw new HttpError(401, 'User is not authenticated.');
    }

    const user = await userService.getById(parseId(req.params.id), req.user.id);
    if (!user) {
        throw new HttpError(404, 'User not found.');
    }

    sendSuccess(res, 200, 'User retrieved successfully.', user);
};

export const createUser: RequestHandler = async (req, res) => {
    if (!req.user) {
        throw new HttpError(401, 'User is not authenticated.');
    }

    const user = await userService.create(parseCreateUser(req.body), req.user.role, req.user.id);
    sendSuccess(res, 201, 'User created successfully.', user);
};

export const updateUser: RequestHandler = async (req, res) => {
    if (!req.user) {
        throw new HttpError(401, 'User is not authenticated.');
    }

    const user = await userService.update(
        parseId(req.params.id),
        parseUpdateUser(req.body),
        req.user.id,
        req.user.role
    );
    sendSuccess(res, 200, 'User updated successfully.', user);
};

export const deleteUser: RequestHandler = async (req, res) => {
    if (!req.user) {
        throw new HttpError(401, 'User is not authenticated.');
    }

    const user = await userService.delete(
        parseId(req.params.id),
        req.user.id,
        req.user.role
    );
    sendSuccess(res, 200, 'User deleted successfully.', user);
};

export const deleteOwnAccount: RequestHandler = async (req, res) => {
    if (!req.user) {
        throw new HttpError(401, 'User is not authenticated.');
    }

    await userService.deleteOwnAccount(req.user.id);
    sendSuccess(res, 200, 'Your account was deleted successfully.', null);
};
