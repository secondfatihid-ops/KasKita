import { HttpError } from './http-error.js';

export const requireObject = (value: unknown): Record<string, unknown> => {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
        throw new HttpError(400, 'The request body must be a JSON object.');
    }

    return value as Record<string, unknown>;
};

export const parseId = (value: unknown): number => {
    if (
        typeof value !== 'number' &&
        (typeof value !== 'string' || !/^[1-9]\d*$/.test(value))
    ) {
        throw new HttpError(400, 'ID must be a positive integer.');
    }

    const id = Number(value);
    if (!Number.isSafeInteger(id) || id < 1) {
        throw new HttpError(400, 'Invalid ID.');
    }

    return id;
};

export const parseName = (value: unknown, label = 'Name'): string => {
    if (typeof value !== 'string') {
        throw new HttpError(400, `${label} must be text.`);
    }

    const name = value.trim();
    if (!name || name.length > 120) {
        throw new HttpError(400, `${label} is required and must be at most 120 characters.`);
    }

    return name;
};
