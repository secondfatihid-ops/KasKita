import { HttpError } from '../../utils/http-error.js';
import { requireObject } from '../../utils/validation.js';

export const parseJoinDecision = (body: unknown): boolean => {
    const input = requireObject(body);
    if (typeof input.approved !== 'boolean') throw new HttpError(400, 'approved must be a boolean.');
    return input.approved;
};
