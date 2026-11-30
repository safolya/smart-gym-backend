

const { Queue, Worker, QueueEvents } = require("bullmq");
const Redis = require("ioredis");

const connection = process.env.REDIS_URL
  ? new Redis(process.env.REDIS_URL, {
      maxRetriesPerRequest: null,
    })
  : new Redis({
      host: process.env.REDIS_HOST || "127.0.0.1",
      port: Number(process.env.REDIS_PORT) || 6379,
      maxRetriesPerRequest: null,
    });

connection.on("connect", () => {
  console.log("BullMQ Redis connected");
});

connection.on("error", (err) => {
  console.error("BullMQ Redis error:", err);
});

module.exports = { Queue, Worker, QueueEvents, connection };


