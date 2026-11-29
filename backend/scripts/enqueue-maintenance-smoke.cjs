const maintenanceQueue = require("../src/queues/maintanence.queue");

async function main() {
    const job = await maintenanceQueue.add(
        "expire-subscriptions",
        {},
        {
            jobId: `manual-expire-${Date.now()}`
        }
    );

    console.log("Maintenance job queued:", job.id);
}

main()
    .catch((error) => {
        console.error(error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await maintenanceQueue.close();
    });