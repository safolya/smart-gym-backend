const path = require("path");

require("dotenv").config({
    path: path.resolve(__dirname, "../.env")
});

const notificationQueue = require("../src/queues/notification.queue");
const prisma = require("../src/config/db");

console.log(
    "Database host:",
    new URL(process.env.DATABASE_URL).hostname
);

const sleep = (ms) =>
    new Promise((resolve) => setTimeout(resolve, ms));

async function waitForCompletion(jobId) {
    const timeout = Date.now() + 90000;

    while (Date.now() < timeout) {
        const job = await notificationQueue.getJob(jobId);

        if (!job) {
            throw new Error("Job not found");
        }

        const state = await job.getState();

        if (state === "completed") {
            return job;
        }

        if (state === "failed") {
            throw new Error(await job.getFailedReason());
        }

        await sleep(500);
    }

    throw new Error("Job processing timed out");
}

async function main() {
    const jobId = `smoke-idempotency-${Date.now()}`;

    const payload = {
        userId: "788910fa-1363-4822-a41f-811dfd143a19",
        gymId: "b1990c00-32eb-4342-ae30-bf7205bf9f6e",
        title: "Idempotency Smoke Test",
        message: "Testing duplicate notification prevention."
    };

    // First processing
    await notificationQueue.add(
        "subscription-expiry-reminder",
        payload,
        {
            jobId,
            delay: 0
        }
    );

    await waitForCompletion(jobId);

    const firstCount = await prisma.notification.count({
        where: {
            idempotencyKey: `notification:${jobId}`
        }
    });

    console.log("Notifications after first run:", firstCount);

    // Remove the completed BullMQ job so the same ID
    // can be enqueued again.
    const completedJob = await notificationQueue.getJob(jobId);
    await completedJob.remove();

    // Replay the exact same event with the exact same ID.
    await notificationQueue.add(
        "subscription-expiry-reminder",
        payload,
        {
            jobId,
            delay: 0
        }
    );

    await waitForCompletion(jobId);

    const retryCount = await prisma.notification.count({
        where: {
            idempotencyKey: `notification:${jobId}`
        }
    });

    console.log("Notifications after retry:", retryCount);

    if (firstCount !== 1 || retryCount !== 1) {
        throw new Error("Notification idempotency test failed");
    }

    console.log("Notification idempotency test passed!");

    const finalJob = await notificationQueue.getJob(jobId);

    if (finalJob) {
        await finalJob.remove();
    }
}

main()
    .catch((error) => {
        console.error(error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await notificationQueue.close();
        await prisma.$disconnect();
        await prisma.pool?.end();
    });