const maintenanceQueue = require("../queues/maintanence.queue");

async function setupSchedulers() {
    await maintenanceQueue.upsertJobScheduler(
        "expire-subscriptions-daily",
        {
            every: 24 * 60 * 60 * 1000,
        },
        {
            name: "expire-subscriptions",
            data: {},
            opts: {
                attempts: 3,

                backoff: {
                    type: "exponential",
                    delay: 5000,
                },

                removeOnComplete: {
                    age: 7 * 24 * 60 * 60,
                    count: 1000,
                },

                removeOnFail: {
                    age: 14 * 24 * 60 * 60,
                },
            },
        }
    );
}

module.exports = setupSchedulers;