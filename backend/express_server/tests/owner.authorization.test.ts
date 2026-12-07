import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';

import { HttpError } from '../src/utils/http-error.js';

process.env.DATABASE_URL = 'mysql://test:test@127.0.0.1:3306/kaskita';
process.env.JWT_SECRET = 'test-secret-with-more-than-thirty-two-bytes';

const [{ default: app }, { authService }, { categoryService }, { transactionService }, { userService }] =
    await Promise.all([
        import('../src/app.js'),
        import('../src/modules/auth/auth.service.js'),
        import('../src/modules/categories/category.service.js'),
        import('../src/modules/transactions/transaction.service.js'),
        import('../src/modules/users/user.service.js')
    ]);

test('owner inherits cashier transaction access and can manage categories and cashier accounts', async () => {
    const originalAuthenticate = authService.authenticate;
    const originalOwnerLogin = authService.loginOwner;
    const originalCreateCategory = categoryService.create;
    const originalCreateUser = userService.create;
    const originalGetUsers = userService.getAll;
    const originalGetTransactions = transactionService.getAll;

    authService.authenticate = async (token) => ({
        id: token === 'owner-token' ? 1 : 2,
        email: token === 'owner-token' ? 'owner@example.com' : 'cashier@example.com',
        role: token === 'owner-token' ? 'owner' : 'cashier'
    });
    authService.loginOwner = async () => ({
        token: 'owner-token',
        user: { id: 1, name: 'Owner', email: 'owner@example.com', role: 'owner' }
    });
    categoryService.create = async (input) => ({ id: 3, ...input });
    userService.create = async (input, actorRole, actorId) => {
        assert.equal(actorRole, 'owner');
        assert.equal(actorId, 1);
        if (input.role !== 'cashier') throw new HttpError(403, 'Owners can only manage cashier accounts.');
        return { id: 4, name: input.name, email: input.email, role: { name: input.role } };
    };
    userService.getAll = async (ownerId) => {
        assert.equal(ownerId, 1);
        return [{ id: 2, ownerId, role: { name: 'cashier' } }];
    };
    transactionService.getAll = async () => [];

    const server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');

    try {
        const address = server.address();
        assert.ok(address && typeof address !== 'string');
        const baseUrl = `http://127.0.0.1:${address.port}`;

        const ownerLogin = await fetch(`${baseUrl}/api/auth/owner/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: 'owner@example.com', password: 'owner-password' })
        });
        assert.equal(ownerLogin.status, 200);

        const cashierCreation = await fetch(`${baseUrl}/api/users`, {
            method: 'POST',
            headers: {
                Authorization: 'Bearer owner-token',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                name: 'Cashier Baru',
                email: 'new-cashier@example.com',
                password: 'strong-password',
                role: 'cashier'
            })
        });
        assert.equal(cashierCreation.status, 201);

        const ownerCreation = await fetch(`${baseUrl}/api/users`, {
            method: 'POST',
            headers: {
                Authorization: 'Bearer owner-token',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                name: 'Owner Baru',
                email: 'new-owner@example.com',
                password: 'strong-password',
                role: 'owner'
            })
        });
        assert.equal(ownerCreation.status, 403);

        const categoryCreation = await fetch(`${baseUrl}/api/categories`, {
            method: 'POST',
            headers: {
                Authorization: 'Bearer owner-token',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ name: 'Bahan Baku', typeId: 1 })
        });
        assert.equal(categoryCreation.status, 201);

        const ownerTransactions = await fetch(`${baseUrl}/api/transactions`, {
            headers: { Authorization: 'Bearer owner-token' }
        });
        assert.equal(ownerTransactions.status, 200);

        const cashierUsers = await fetch(`${baseUrl}/api/users`, {
            headers: { Authorization: 'Bearer cashier-token' }
        });
        assert.equal(cashierUsers.status, 403);

        const cashierCategory = await fetch(`${baseUrl}/api/categories`, {
            method: 'POST',
            headers: {
                Authorization: 'Bearer cashier-token',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ name: 'Bahan Baku', typeId: 1 })
        });
        assert.equal(cashierCategory.status, 403);
    } finally {
        authService.authenticate = originalAuthenticate;
        authService.loginOwner = originalOwnerLogin;
        categoryService.create = originalCreateCategory;
        userService.create = originalCreateUser;
        userService.getAll = originalGetUsers;
        transactionService.getAll = originalGetTransactions;
        await new Promise<void>((resolve, reject) => {
            server.close((error) => (error ? reject(error) : resolve()));
        });
    }
});
