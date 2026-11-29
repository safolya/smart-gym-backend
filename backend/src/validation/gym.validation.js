const { z } = require("zod");

const createGymSchema = z.object({
    body: z.object({
        name: z
            .string()
            .trim()
            .min(1, "Gym name is required"),

        location: z
            .string()
            .trim()
            .min(1, "Gym location is required"),
    }),
});

const joinGymSchema = z.object({
    params: z.object({
        gymId: z
            .string()
            .uuid("Invalid gym ID"),
    }),
});

module.exports = {
    createGymSchema,
    joinGymSchema,
};