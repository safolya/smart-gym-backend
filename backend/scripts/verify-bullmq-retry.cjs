require("dotenv").config();

const { Queue, Worker, QueueEvents, connection } =
    require("../src/config/bullmq");

const queueName = `retry-verification-${Date.now()}`;

async function verifyRetry() {
    const queue = new Queue(queueName, { connection });
    const queueEvents = new QueueEvents(queueName, { connection });

    let attemptsSeen = 0;
    let worker;

    try {
        worker = new Worker(
            queueName,
            async (job) => {
                attemptsSeen++;

                console.log(
                    `Processing attempt: ${attemptsSeen}`
                );

                // Intentionally fail the first attempt.
                if (attemptsSeen === 1) {
                    throw new Error("Intentional retry test failure");
                }

                return {
                    success: true,
                    attemptsSeen,
                };
            },
            { connection }
        );

        await Promise.all([
            queue.waitUntilReady(),
            queueEvents.waitUntilReady(),
            worker.waitUntilReady(),
        ]);

        const job = await queue.add(
            "retry-test",
            {},
            {
                attempts: 3,
                backoff: {
                    type: "fixed",
                    delay: 250,
                },
                removeOnComplete: true,
            }
        );

        const result = await job.waitUntilFinished(
            queueEvents,
            15000
        );

        console.log("\nRetry test result:", result);

        if (attemptsSeen !== 2 || !result.success) {
            throw new Error("Retry verification failed");
        }

        console.log("BullMQ retry verification passed!");

    } finally {
        if (worker) await worker.close();
        await queueEvents.close();
        await queue.close();
    }
}

verifyRetry().catch((error) => {
    console.error("Retry verification failed:", error);
    process.exitCode = 1;
});