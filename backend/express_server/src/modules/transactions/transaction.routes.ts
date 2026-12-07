import { Router } from 'express';

import { authenticate } from '../../middlewares/auth.middleware.js';
import { requireRole } from '../../middlewares/role.middleware.js';
import { uploadReceipt, verifyReceiptSignature } from '../../middlewares/upload.middleware.js';
import {
    createTransaction,
    deleteTransaction,
    getTransactionById,
    getTransactions,
    getBalance,
    updateTransaction
} from './transaction.controller.js';

const router = Router();

router.use(authenticate, requireRole('cashier', 'owner'));
router.get('/balance', getBalance);
router.get('/', getTransactions);
router.get('/:id', getTransactionById);
router.post('/', uploadReceipt, verifyReceiptSignature, createTransaction);
router.put('/:id', uploadReceipt, verifyReceiptSignature, updateTransaction);
router.delete('/:id', deleteTransaction);

export default router;
