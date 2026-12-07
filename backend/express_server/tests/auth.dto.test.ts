import assert from 'node:assert/strict';
import test from 'node:test';

import { parseLogin, parseRegister } from '../src/modules/auth/auth.dto.js';

test('login rejects passwords exceeding bcrypt byte limit', () => {
    assert.throws(
        () =>
            parseLogin({
                email: 'cashier@example.com',
                password: 'a'.repeat(73)
            }),
        /no more than 72 bytes/
    );
});

test('login normalizes email while accepting existing shorter passwords', () => {
    assert.deepEqual(parseLogin({ email: ' OWNER@EXAMPLE.COM ', password: 'oldpass' }), {
        email: 'owner@example.com',
        password: 'oldpass'
    });
});

test('registration validates name, email, and a strong password', () => {
    assert.deepEqual(
        parseRegister({
            name: '  New Cashier ',
            email: ' NEW@EXAMPLE.COM ',
            password: 'secure-password'
        }),
        {
            name: 'New Cashier',
            email: 'new@example.com',
            password: 'secure-password',
            role: 'owner'
        }
    );
    assert.throws(
        () => parseRegister({ name: 'New Cashier', email: 'new@example.com', password: 'short' }),
        /at least 8 characters/
    );
});
