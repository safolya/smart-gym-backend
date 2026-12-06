const { z } = require("zod");

const createSubscriptionSchema = z.object({
    params: z.object({
        gymId: z
            .string()
            .uuid("Invalid gym ID"),

        planId: z
            .string()
            .uuid("Invalid plan ID"),
    }),
});

const listGymSubscriptionsSchema = z.object({
    params: z.any(),
    query: z.object({
        status: z.enum(["ACTIVE", "EXPIRE", "CANCELLED"]).optional(),
    }).strict(),
});

module.exports = {
    createSubscriptionSchema,
    listGymSubscriptionsSchema,
};
