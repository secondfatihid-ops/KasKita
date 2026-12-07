import type { RequestHandler } from 'express';

import { transactionService } from './transaction.service.js';
import { parseTransactionInput } from './transaction.dto.js';
import { HttpError } from '../../utils/http-error.js';
import { parseId } from '../../utils/validation.js';
import { sendSuccess } from '../../utils/response.js';

const serializeTransaction = (transaction: Awaited<ReturnType<typeof transactionService.getAll>>[number]) => {
    const newestReceipt = transaction.receipts[0];

    return {
        id: transaction.id,
        user_id: transaction.userId,
        category_id: transaction.categoryId,
        amount: transaction.amount.toFixed(2),
        description: transaction.description,
        transaction_date: transaction.transactionDate ? transaction.transactionDate.toISOString() : null,
        created_at: transaction.createdAt ? transaction.createdAt.toISOString() : null,
        receipt_image: newestReceipt?.fileUrl ?? null,
        receipts: transaction.receipts.map((receipt) => ({
            id: receipt.id,
            file_url: receipt.fileUrl,
            created_at: receipt.createdAt ? receipt.createdAt.toISOString() : null
        })),
        user_name: transaction.user.name,
        category_name: transaction.category.name,
        category_type: transaction.category.transactionType.name
    };
};

const requireActor = (req: Parameters<RequestHandler>[0]) => {
    if (!req.user) {
        throw new HttpError(401, 'User is not authenticated.');
    }

    return req.user;
};

export const getTransactions: RequestHandler = async (req, res) => {
    const transactions = await transactionService.getAll(requireActor(req));
    sendSuccess(
        res,
        200,
        'Transactions retrieved successfully.',
        transactions.map(serializeTransaction)
    );
};

export const getTransactionById: RequestHandler = async (req, res) => {
    const transaction = await transactionService.getById(
        parseId(req.params.id),
        requireActor(req)
    );

    if (!transaction) {
        throw new HttpError(404, 'Transaction not found.');
    }

    sendSuccess(res, 200, 'Transaction retrieved successfully.', serializeTransaction(transaction));
};

export const createTransaction: RequestHandler = async (req, res) => {
    const actor = requireActor(req);
    const transaction = await transactionService.create(
        actor,
        parseTransactionInput(req.body),
        req.file?.buffer
    );
    sendSuccess(res, 201, 'Transaction created successfully.', serializeTransaction(transaction));
};

export const updateTransaction: RequestHandler = async (req, res) => {
    const transaction = await transactionService.update(
        parseId(req.params.id),
        requireActor(req),
        parseTransactionInput(req.body),
        req.file?.buffer
    );
    sendSuccess(res, 200, 'Transaction updated successfully.', serializeTransaction(transaction));
};

export const deleteTransaction: RequestHandler = async (req, res) => {
    const result = await transactionService.delete(parseId(req.params.id), requireActor(req));
    sendSuccess(
        res,
        200,
        'Transaction deleted successfully.',
        { cleanup_warning: result.cleanupWarning }
    );
};

export const getBalance: RequestHandler = async (req, res) => {
    sendSuccess(res, 200, 'Balance retrieved successfully.', await transactionService.getBalance(requireActor(req)));
};
