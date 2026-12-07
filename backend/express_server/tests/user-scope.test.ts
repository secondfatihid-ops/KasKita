import assert from 'node:assert/strict';
import test from 'node:test';

import { ownerCashierScope } from '../src/modules/users/user.repository.js';

test('Owner cashier scope contains only active Cashiers owned by that Owner', () => {
    assert.deepEqual(ownerCashierScope(17), {
        ownerId: 17,
        role: { name: 'cashier' },
        deletedAt: null
    });
});
