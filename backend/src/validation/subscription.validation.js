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

module.exports = {
    createSubscriptionSchema,
};