
const redis = require("../config/redis");
const prisma = require("../config/db");
const notificationQueue = require("../queues/notification.queue");
const maintenanceQueue = require("../queues/maintanence.queue");
const { connection: bullmqConnection } = require("../config/bullmq");

const closeRedisClient = async (client) => {
    if (!client || client.status === "end") return;

    try {
        if (client.status === "ready") {
            await client.quit();
        } else {
            client.disconnect();
        }
    } catch (error) {
        if (client.status !== "end") client.disconnect();
        throw error;
    }
};

afterAll(async () => {
    // Jest runs this global hook only after all test files and their afterEach hooks finish.
    // Queue connections use the shared BullMQ client, so close wrappers before their client.
    try {
        await notificationQueue.close();
    } catch (error) {
        console.error("Failed to close notification queue:", error);
    }

    try {
        await maintenanceQueue.close();
    } catch (error) {
        console.error("Failed to close maintenance queue:", error);
    }

    // Queue.close() leaves the raw shared ioredis client open. Close it exactly once here.
    try {
        await closeRedisClient(bullmqConnection);
    } catch (error) {
        console.error("Failed to close BullMQ Redis connection:", error);
    }

    // Close the standalone Redis client imported by tests (not the BullMQ client).
    try {
        await closeRedisClient(redis);
    } catch (error) {
        console.error("Failed to close Redis client:", error);
    }

    // Disconnect Prisma
    try {
        await prisma.$disconnect();
    } catch (error) {
        console.error("Failed to disconnect Prisma:", error);
    }

    // Close the actual pg Pool
    try {
        if (prisma.pool) {
            await prisma.pool.end();
        }
    } catch (error) {
        console.error("Failed to close PostgreSQL pool:", error);
    }
});
