
const redis = require("../config/redis");
const prisma = require("../config/db");
const notificationQueue = require("../queues/notification.queue");
const maintenanceQueue = require("../queues/maintanence.queue");

afterAll(async () => {
    // Close BullMQ queues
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

    // Close Redis
    try {
        if (redis.status === "ready") {
            await redis.quit();
        } else {
            redis.disconnect();
        }
    } catch (error) {
        redis.disconnect();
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