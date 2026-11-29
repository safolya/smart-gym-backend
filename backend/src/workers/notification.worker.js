
require("dotenv").config();

const { Worker, connection } = require("../config/bullmq");
const notificationService = require("../services/notification.service");
const worker = new Worker(
    "notifications",
    async (job) => {
        if (job.name === "subscription-expiry-reminder") {
            const { userId, gymId, title, message } = job.data;
           
        const notification =
            await notificationService.createNotification({
                userId,
                gymId,
                title,
                message,
                type: "SUBSCRIPTION",
                idempotencyKey: `notification:${job.id}`,
            })


            return { success: true,
                notificationId: notification.id
             };
        }else{
            throw new Error(`Unknown notification job: ${job.name}`)
        }
    },
    { connection }
);

worker.on("completed", (job) => {
    console.log(
        `Notification job completed: ${job.id}`
    );
});

worker.on("failed", (job, error) => {
    console.error("Notification job failed:", {
        jobId: job?.id,
        jobName: job?.name,
        attemptsMade: job?.attemptsMade,
        maxAttempts: job?.opts?.attempts,
        error: error.message,
    });
});

worker.on("error", (error) => {
    console.error("Notification worker error:", error);
});


module.exports = worker;