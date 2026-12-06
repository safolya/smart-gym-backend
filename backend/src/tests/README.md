# Backend test services

Jest must use a disposable PostgreSQL database through `TEST_DATABASE_URL`. The test setup rejects a test database that points to the same host and database name as `DATABASE_URL`.

Tests never inherit the application's `REDIS_URL`. Set `TEST_REDIS_URL` to a dedicated test Redis service. If it is unset, Jest is restricted to `redis://127.0.0.1:6379`; it does not fall back to the Redis URL loaded from `.env`. The setup rejects a test Redis URL that resolves to the same host and port as the application's Redis configuration.

For local testing, start an isolated Redis container and point Jest at it:

```powershell
docker run --rm --name repwise-test-redis -p 6379:6379 redis:7-alpine
$env:TEST_REDIS_URL = 'redis://127.0.0.1:6379'
$env:TEST_DATABASE_URL = '<dedicated-test-database-url>'
npm test -- --runTestsByPath src/tests/auth.me.test.js
```

Do not set `TEST_REDIS_URL` or `TEST_DATABASE_URL` to production or shared service endpoints.
