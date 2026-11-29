const { z } = require("zod");

const addProgressSchema = z.object({
    params: z.object({
        gymId: z
            .string()
            .uuid("Invalid gym ID"),
    }),

    body: z.object({
        weight: z.coerce
            .number()
            .positive("Weight must be greater than 0"),

        bodyFat: z.coerce
            .number()
            .min(0, "Body fat cannot be negative")
            .max(100, "Body fat cannot be greater than 100"),

        notes: z
            .string()
            .trim()
            .max(500, "Notes cannot exceed 500 characters")
            .optional(),
    }),
});

const getProgressSchema = z.object({
    params: z.object({
        gymId: z
            .string()
            .uuid("Invalid gym ID"),
    }),
});

const weightTrendSchema = z.object({
    params: z.object({
        gymId: z
            .string()
            .uuid("Invalid gym ID"),
    }),
});

module.exports = {
    addProgressSchema,
    getProgressSchema,
    weightTrendSchema,
};