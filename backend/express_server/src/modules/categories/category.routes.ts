import { Router } from 'express';

import { authenticate } from '../../middlewares/auth.middleware.js';
import { requireOwner, requireRole } from '../../middlewares/role.middleware.js';
import {
    createCategory,
    deleteCategory,
    getCategory,
    getCategories,
    getTransactionTypes,
    updateCategory
} from './category.controller.js';

const router = Router();

router.use(authenticate, requireRole('cashier', 'owner'));
router.get('/types', getTransactionTypes);
router.get('/', getCategories);
router.get('/:id', getCategory);
router.post('/', requireOwner, createCategory);
router.put('/:id', requireOwner, updateCategory);
router.delete('/:id', requireOwner, deleteCategory);

export default router;
