const { z } = require("zod");

const createPlanSchema = z.object({
    params: z.object({
        gymId: z
            .string()
            .uuid("Invalid gym ID"),
    }),

    body: z.object({
        name: z
            .string()
            .trim()
            .min(1, "Plan name is required"),

        price: z.coerce
            .number()
            .positive("Price must be greater than 0"),

        duration: z.coerce
            .number()
            .int("Duration must be a whole number")
            .positive("Duration must be greater than 0"),
    }),
});

module.exports = {
    createPlanSchema,
};