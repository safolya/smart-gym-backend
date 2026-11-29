require("dotenv").config();

const maintenanceWorker = require("./workers/maintanence.worker");
const notificationWorker = require("./workers/notification.worker");

const maintenanceQueue = require("./queues/maintanence.queue");
const setupSchedulers = require("./utils/scheduler");

const prisma = require("./config/db");

let isShuttingDown = false;

async function startWorkers() {
    // Wait until Redis connections are ready.
    await Promise.all([
        maintenanceWorker.waitUntilReady(),
        notificationWorker.waitUntilReady(),
        maintenanceQueue.waitUntilReady(),
    ]);

    // Register the recurring maintenance job.
    await setupSchedulers();

    console.log("Maintenance worker started");
    console.log("Notification worker started");
    console.log("Maintenance scheduler registered");
}

async function shutdown(signal) {
    if (isShuttingDown) return;

    isShuttingDown = true;

    console.log(`${signal} received. Shutting down workers...`);

    try {
        // Stop workers and the maintenance queue.
        await Promise.all([
            maintenanceWorker.close(),
            notificationWorker.close(),
            maintenanceQueue.close(),
        ]);

        // Close database connections.
        await prisma.$disconnect();

        if (prisma.pool) {
            await prisma.pool.end();
        }

        console.log("Workers shut down successfully");

        process.exit(0);
    } catch (error) {
        console.error("Worker shutdown failed:", error);

        process.exit(1);
    }
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

startWorkers().catch(async (error) => {
    console.error("Worker startup failed:", error);
    await shutdown("STARTUP_FAILURE");
});