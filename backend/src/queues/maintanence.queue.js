const { Queue, connection } = require("../config/bullmq");

const maintenanceQueue = new Queue("maintenance", { 
    
    connection,

     defaultJobOptions: {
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

 });

module.exports = maintenanceQueue;