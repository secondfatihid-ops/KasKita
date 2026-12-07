import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';

process.env.DATABASE_URL = 'mysql://test:test@127.0.0.1:3306/kaskita';
process.env.JWT_SECRET = 'test-secret-with-more-than-thirty-two-bytes';

const { default: app } = await import('../src/app.js');

test('API root, protected routes, and not-found responses work without database access', async () => {
    const server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');

    try {
        const address = server.address();
        assert.ok(address && typeof address !== 'string');
        const baseUrl = `http://127.0.0.1:${address.port}`;

        const root = await fetch(`${baseUrl}/`);
        assert.equal(root.status, 200);
        assert.equal((await root.json()).success, true);

        const protectedRoute = await fetch(`${baseUrl}/api/transactions`);
        assert.equal(protectedRoute.status, 401);

        const categoryTypes = await fetch(`${baseUrl}/api/categories/types`);
        assert.equal(categoryTypes.status, 401);

        const missing = await fetch(`${baseUrl}/not-found`);
        assert.equal(missing.status, 404);

        const flutterWebPreflight = await fetch(`${baseUrl}/api/auth/owner/login`, {
            method: 'OPTIONS',
            headers: {
                Origin: 'http://localhost:51655',
                'Access-Control-Request-Method': 'POST',
                'Access-Control-Request-Headers': 'content-type'
            }
        });
        assert.equal(flutterWebPreflight.status, 204);
        assert.equal(
            flutterWebPreflight.headers.get('access-control-allow-origin'),
            'http://localhost:51655'
        );

        const externalPreflight = await fetch(`${baseUrl}/api/auth/owner/login`, {
            method: 'OPTIONS',
            headers: {
                Origin: 'http://example.com',
                'Access-Control-Request-Method': 'POST'
            }
        });
        assert.equal(externalPreflight.status, 403);
    } finally {
        await new Promise<void>((resolve, reject) => {
            server.close((error) => (error ? reject(error) : resolve()));
        });
    }
});
