const { Queue, connection } = require("../config/bullmq");

const notificationQueue = new Queue("notifications", { 
    
    connection ,

    defaultJobOptions: {
        // Initial attempt + 4 retries
        attempts: 5,

        // Retry after 1s, 2s, 4s, 8s...
        backoff: {
            type: "exponential",
            delay: 1000,
        },

        // Keep completed jobs for debugging/history
        removeOnComplete: {
            age: 24 * 60 * 60,
            count: 1000,
        },

        // Keep failed jobs for investigation
        removeOnFail: {
            age: 7 * 24 * 60 * 60,
        },
    },
});

module.exports = notificationQueue;