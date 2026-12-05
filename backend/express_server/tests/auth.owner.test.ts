import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';

process.env.DATABASE_URL = 'mysql://test:test@127.0.0.1:3306/kaskita';
process.env.JWT_SECRET = 'test-secret-with-more-than-thirty-two-bytes';

const [{ default: app }, { authService }] = await Promise.all([
    import('../src/app.js'),
    import('../src/modules/auth/auth.service.js')
]);

test('cashier registration is public and developer routes are unavailable', async () => {
    const originalRegister = authService.register;
    authService.register = async (input) => ({
        token: 'registered-token',
        user: {
            id: 5,
            name: input.name,
            email: input.email,
            role: 'cashier'
        }
    });
    const server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');

    try {
        const address = server.address();
        assert.ok(address && typeof address !== 'string');
        const baseUrl = `http://127.0.0.1:${address.port}`;

        const developerLogin = await fetch(`${baseUrl}/api/auth/devloper/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: 'developer@example.com', password: 'secure-password' })
        });
        assert.equal(developerLogin.status, 404);

        const developerApi = await fetch(`${baseUrl}/api/developer/roles`);
        assert.equal(developerApi.status, 404);

        const registration = await fetch(`${baseUrl}/api/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: 'New Cashier',
                email: 'new@example.com',
                password: 'secure-password'
            })
        });
        assert.equal(registration.status, 201);
        const registrationBody = await registration.json();
        assert.equal(registrationBody.token, 'registered-token');
        assert.equal(registrationBody.data.role, 'cashier');
    } finally {
        authService.register = originalRegister;
        await new Promise<void>((resolve, reject) => {
            server.close((error) => (error ? reject(error) : resolve()));
        });
    }
});
