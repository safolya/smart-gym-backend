const { z } = require("zod");

const createWorkoutSchema = z.object({
    params: z.object({
        gymId: z
            .string()
            .uuid("Invalid gym ID"),
    }),

    body: z.object({
        logs: z
            .array(
                z.object({
                    exerciseId: z
                        .string()
                        .uuid("Invalid exercise ID"),

                    sets: z
                        .coerce
                        .number()
                        .int("Sets must be a whole number")
                        .positive("Sets must be greater than 0"),

                    reps: z
                        .coerce
                        .number()
                        .int("Reps must be a whole number")
                        .positive("Reps must be greater than 0"),

                    weight: z
                        .coerce
                        .number()
                        .nonnegative("Weight cannot be negative"),
                })
            )
            .min(1, "At least one workout log is required"),
    }),
});

module.exports = {
    createWorkoutSchema,
};