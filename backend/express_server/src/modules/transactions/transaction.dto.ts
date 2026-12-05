import { HttpError } from '../../utils/http-error.js';
import { requireObject } from '../../utils/validation.js';

export interface TransactionInput {
    categoryId: number;
    amount: string;
    description: string | null;
    transactionDate?: Date;
}

const parsePositiveId = (value: unknown, label: string): number => {
    const id = typeof value === 'string' ? Number(value) : value;
    if (typeof id !== 'number' || !Number.isSafeInteger(id) || id < 1) {
        throw new HttpError(400, `${label} must be a positive integer.`);
    }

    return id;
};

const parseAmount = (value: unknown): string => {
    const amount = typeof value === 'number' ? String(value) : value;
    if (typeof amount !== 'string' || !/^\d{1,10}$/.test(amount)) {
        throw new HttpError(400, 'Amount must be a whole number with at most 10 digits.');
    }

    if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
        throw new HttpError(400, 'Amount must be greater than zero.');
    }

    return amount;
};

const parseDescription = (value: unknown): string | null => {
    if (value === undefined || value === null || value === '') return null;
    if (typeof value !== 'string' || value.length > 5000) {
        throw new HttpError(400, 'Description must be at most 5,000 characters.');
    }

    return value.trim() || null;
};

const parseTransactionDate = (value: unknown): Date | undefined => {
    if (value === undefined || value === null || value === '') return undefined;
    if (typeof value !== 'string') {
        throw new HttpError(400, 'Transaction date must be an ISO date.');
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
        throw new HttpError(400, 'Invalid transaction date.');
    }

    return date;
};

export const parseTransactionInput = (body: unknown): TransactionInput => {
    const input = requireObject(body);
    if ('user_id' in input) {
        throw new HttpError(400, 'The transaction user is assigned automatically.');
    }

    return {
        categoryId: parsePositiveId(input.category_id, 'Category'),
        amount: parseAmount(input.amount),
        description: parseDescription(input.description),
        transactionDate: parseTransactionDate(input.transaction_date)
    };
};
