const { Worker, connection } = require("../config/bullmq");
const maintenanceService = require("../services/maintenance.service");

const worker = new Worker(
    "maintenance",
    async (job) => {
        if (job.name === "expire-subscriptions") {
            return await maintenanceService.expireSubscriptions();
        }

        throw new Error(`Unknown maintenance job: ${job.name}`);
    },
    { connection }
);

worker.on("completed", (job, result) => {
    console.log(
        `Maintenance job completed: ${job.id}`,
        result
    );
});

worker.on("failed", (job, error) => {
    console.error("Maintenance job failed:", {
        jobId: job?.id,
        jobName: job?.name,
        attemptsMade: job?.attemptsMade,
        maxAttempts: job?.opts?.attempts,
        error: error.message,
    });
});

worker.on("error", (error) => {
    console.error("Maintenance worker error:", error);
});

module.exports = worker;