const dotenv = require("dotenv");

dotenv.config();

if (!process.env.TEST_DATABASE_URL) {
    throw new Error("TEST_DATABASE_URL is not configured");
}

const databaseTarget = (connectionString) => {
    if (!connectionString) return null;

    try {
        const url = new URL(connectionString);
        return `${url.hostname.toLowerCase()}:${url.port || "5432"}${url.pathname}`;
    } catch {
        return null;
    }
};

if (
    databaseTarget(process.env.DATABASE_URL) &&
    databaseTarget(process.env.DATABASE_URL) === databaseTarget(process.env.TEST_DATABASE_URL)
) {
    throw new Error("TEST_DATABASE_URL must point to a separate test database");
}

const redisTarget = (connectionString) => {
    if (!connectionString) return null;

    try {
        const url = new URL(connectionString);
        const defaultPort = url.protocol === "rediss:" ? "6380" : "6379";
        return `${url.hostname.toLowerCase()}:${url.port || defaultPort}`;
    } catch {
        throw new Error("TEST_REDIS_URL must be a valid Redis URL");
    }
};

const configuredRedisUrl = process.env.REDIS_URL;
const testRedisUrl = process.env.TEST_REDIS_URL || "redis://127.0.0.1:6379";
const configuredRedisTarget = configuredRedisUrl
    ? redisTarget(configuredRedisUrl)
    : process.env.REDIS_HOST
        ? `${process.env.REDIS_HOST.toLowerCase()}:${process.env.REDIS_PORT || "6379"}`
        : null;

if (
    configuredRedisTarget &&
    configuredRedisTarget === redisTarget(testRedisUrl)
) {
    throw new Error("TEST_REDIS_URL must use a Redis host separate from REDIS_URL");
}

process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
// Tests never inherit REDIS_URL. Without an explicit test service, use only local Redis.
process.env.REDIS_URL = testRedisUrl;
