import assert from 'node:assert/strict';
import test from 'node:test';

import { transactionAccessFilter } from '../src/modules/transactions/transaction.repository.js';

test('cashier transaction access is restricted to their own user ID', () => {
    assert.deepEqual(transactionAccessFilter({ id: 21 }), { userId: 21 });
});

test('owner transaction access includes owner and owned cashiers', () => {
    assert.deepEqual(transactionAccessFilter({ id: 1, role: 'owner' }), {
        user: { OR: [{ id: 1 }, { ownerId: 1 }] }
    });
});

test('cashier transaction access includes its Owner space after approval', () => {
    assert.deepEqual(transactionAccessFilter({ id: 21, role: 'cashier', ownerId: 1 }), {
        user: { OR: [{ id: 1 }, { ownerId: 1 }] }
    });
});
