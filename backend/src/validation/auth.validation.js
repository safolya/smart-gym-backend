const { z } = require("zod");

const registerSchema = z.object({
    body: z.object({
        email: z
            .string()
            .email("Invalid email address"),

        password: z
            .string()
            .min(5, "Password must be at least 5 characters"),
    }),
});

const loginSchema = z.object({
    body: z.object({
        email: z
            .string()
            .email("Invalid email address"),

        password: z
            .string()
            .min(1, "Password is required"),
    }),
});

module.exports = {
    registerSchema,
    loginSchema,
};