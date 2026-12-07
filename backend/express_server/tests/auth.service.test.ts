import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import test from 'node:test';
import type { Prisma } from '@prisma/client';

import type { JwtService } from '../src/utils/jwt.js';

process.env.DATABASE_URL = 'mysql://test:test@127.0.0.1:3306/kaskita';
process.env.JWT_SECRET = 'test-secret-with-more-than-thirty-two-bytes';

const [{ AuthService }, { HttpError }] = await Promise.all([
    import('../src/modules/auth/auth.service.js'),
    import('../src/utils/http-error.js')
]);

const credentials = {
    email: 'account@example.com',
    password: 'correct-password'
};

const createAuthService = async (roleName: 'owner' | 'cashier') => {
    const user: Prisma.UserGetPayload<{ include: { role: true } }> = {
        id: 1,
        name: 'Test User',
        email: credentials.email,
        password: await bcrypt.hash(credentials.password, 4),
            roleId: 1,
            ownerId: null,
        createdAt: null,
        role: {
            id: 1,
            name: roleName,
            description: null,
            createdAt: null
        }
    };

    const repository = {
        findByEmail: async () => user,
        findById: async () => ({
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role.name,
            ownerId: null
        }),
        createAccount: async (input: {
            name: string;
            email: string;
            password: string;
            roleName: 'owner' | 'cashier';
        }) => ({
            id: user.id,
            name: input.name,
            email: input.email,
            role: { name: input.roleName }
        })
    };
    const tokenService: JwtService = {
        generateToken: () => 'test-token',
        verifyToken: () => user.id
    };

    return new AuthService(repository, tokenService);
};

test('owner login accepts an owner and returns a token', async () => {
    const authService = await createAuthService('owner');
    const result = await authService.loginOwner(credentials);

    assert.equal(result.token, 'test-token');
    assert.equal(result.user.role, 'owner');
});

test('cashier login rejects owner credentials', async () => {
    const authService = await createAuthService('owner');

    await assert.rejects(
        authService.login(credentials),
        (error: unknown) => error instanceof HttpError && error.statusCode === 401
    );
});

test('shared login accepts cashier accounts', async () => {
    const authService = await createAuthService('cashier');
    const result = await authService.login(credentials);

    assert.equal(result.user.role, 'cashier');
});

test('registration hashes the password and creates the selected role', async () => {
    let storedPassword = '';
    const authService = new AuthService(
        {
            findByEmail: async () => null,
            findById: async () => null,
            createAccount: async (input) => {
                storedPassword = input.password;
                return {
                    id: 2,
                    name: input.name,
                    email: input.email,
                    role: { name: input.roleName }
                };
            }
        },
        {
            generateToken: () => 'registered-token',
            verifyToken: () => 2
        }
    );

    const result = await authService.register({
        name: 'New Cashier',
        email: 'new@example.com',
        password: 'secure-password',
        role: 'cashier'
    });

    assert.equal(result.token, 'registered-token');
    assert.equal(result.user.role, 'cashier');
    assert.notEqual(storedPassword, 'secure-password');
    assert.equal(await bcrypt.compare('secure-password', storedPassword), true);
});
