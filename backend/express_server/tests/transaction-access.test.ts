import assert from 'node:assert/strict';
import test from 'node:test';

import { transactionAccessFilter } from '../src/modules/transactions/transaction.repository.js';

test('cashier transaction access is restricted to their own user ID', () => {
    assert.deepEqual(transactionAccessFilter({ id: 21 }), { userId: 21 });
});

test('owner transaction access uses the same per-user scope as cashier access', () => {
    assert.deepEqual(transactionAccessFilter({ id: 1 }), { userId: 1 });
});
