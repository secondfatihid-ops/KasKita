import assert from 'node:assert/strict';
import test from 'node:test';

import { parseTransactionInput } from '../src/modules/transactions/transaction.dto.js';

test('transaction input accepts whole-number amounts and nullable description', () => {
    assert.deepEqual(
        parseTransactionInput({
            category_id: '2',
            amount: '12500',
            description: '  Belanja stok  '
        }),
        {
            categoryId: 2,
            amount: '12500',
            description: 'Belanja stok',
            transactionDate: undefined
        }
    );
});

test('transaction amount rejects decimals, negative, zero, and overflow', () => {
    for (const amount of ['-1', '0', '12.50', '12345678901']) {
        assert.throws(
            () => parseTransactionInput({ category_id: 1, amount }),
            /Amount/
        );
    }
});

test('transaction user is always assigned by the authenticated account', () => {
    assert.throws(
        () => parseTransactionInput({ category_id: 1, amount: 25, user_id: 4 }),
        /assigned automatically/
    );
});

test('transaction IDs and date strings are validated', () => {
    assert.throws(
        () => parseTransactionInput({ category_id: '0', amount: '1' }),
        /Category/
    );
    assert.throws(
        () =>
            parseTransactionInput({
                category_id: 1,
                amount: '1',
                transaction_date: 'not-a-date'
            }),
        /transaction date/i
    );
});
