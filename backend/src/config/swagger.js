const swaggerJsdoc = require("swagger-jsdoc");

const options = {
    definition: {
        openapi: "3.0.0",

        info: {
            title: "Smart Gym API",
            version: "1.0.0",
            description:
                "Backend API for gym management, memberships, subscriptions, workouts, progress tracking, notifications, and AI insights.",
        },


        servers: [
            {
                url: "https://smart-gym-backend-k21d.onrender.com",
                description: "Production server (Render)",
            },
            {
                url: "http://localhost:5000",
                description: "Local development server",
            },
        ],


        components: {
            securitySchemes: {
                cookieAuth: {
                    type: "apiKey",
                    in: "cookie",
                    name: "token",
                    description:
                        "Authentication JWT stored in the httpOnly token cookie.",
                },
            },

            schemas: {
                AuthCredentials: {
                    type: "object",
                    required: ["email", "password"],
                    properties: {
                        email: {
                            type: "string",
                            format: "email",
                            example: "user@gmail.com",
                        },
                        password: {
                            type: "string",
                            format: "password",
                            example: "password123",
                        },
                    },
                },

                RegisterResponse: {
                    type: "object",
                    properties: {
                        message: {
                            type: "string",
                            example: "User Succesfully Register",
                        },
                        user: {
                            type: "object",
                            properties: {
                                id: {
                                    type: "string",
                                    format: "uuid",
                                },
                                email: {
                                    type: "string",
                                    format: "email",
                                },
                                role: {
                                    type: "string",
                                    example: "USER",
                                },
                            },
                        },
                    },
                },

                GymMembershipSummary: {
                    type: "object",
                    required: ["gymId", "gymName", "role"],
                    properties: {
                        gymId: { type: "string", format: "uuid" },
                        gymName: { type: "string", example: "Iron Fitness" },
                        role: { type: "string", enum: ["MEMBER", "OWNER", "TRAINER"] },
                    },
                },

                CurrentUserResponse: {
                    type: "object",
                    required: ["user", "memberships"],
                    properties: {
                        user: {
                            type: "object",
                            required: ["id", "email", "role"],
                            properties: {
                                id: { type: "string", format: "uuid" },
                                email: { type: "string", format: "email" },
                                role: { type: "string", enum: ["USER", "OWNER", "TRAINER", "ADMIN"] },
                            },
                        },
                        memberships: {
                            type: "array",
                            items: { $ref: "#/components/schemas/GymMembershipSummary" },
                        },
                    },
                },

                ErrorResponse: {
                    type: "object",
                    properties: {
                        success: {
                            type: "boolean",
                            example: false,
                        },
                        message: {
                            type: "string",
                            example: "Invalid request",
                        },
                    },
                },

                CreateGymRequest: {
                    type: "object",
                    required: ["name", "location"],
                    properties: {
                        name: {
                            type: "string",
                            example: "Iron Fitness Gym"
                        },
                        location: {
                            type: "string",
                            example: "Kolkata, West Bengal"
                        }
                    }
                },

                GymResponse: {
                    type: "object",
                    properties: {
                        id: {
                            type: "string",
                            format: "uuid",
                            example: "550e8400-e29b-41d4-a716-446655440000"
                        },
                        name: {
                            type: "string",
                            example: "Iron Fitness Gym"
                        },
                        location: {
                            type: "string",
                            example: "Kolkata, West Bengal"
                        }
                    }
                },
                MembershipResponse: {
                    type: "object",
                    properties: {
                        id: {
                            type: "string",
                            format: "uuid",
                            example: "550e8400-e29b-41d4-a716-446655440000"
                        },
                        userId: {
                            type: "string",
                            format: "uuid",
                            example: "7d3e8c1a-2f64-4d6d-9f2b-123456789abc"
                        },
                        gymId: {
                            type: "string",
                            format: "uuid",
                            example: "4a7d8b2c-91e3-4f56-a789-123456789abc"
                        },
                        role: {
                            type: "string",
                            example: "MEMBER"
                        }
                    }
                },
                GymMemberResponse: {
                    type: "object",
                    required: ["id", "email", "name", "role"],
                    properties: {
                        id: { type: "string", format: "uuid" },
                        email: { type: "string", format: "email" },
                        name: { type: "string", nullable: true, example: "Alex Morgan" },
                        role: { type: "string", enum: ["MEMBER", "OWNER", "TRAINER"] },
                    },
                },
                CreatePlanRequest: {
                    type: "object",
                    required: ["name", "price", "duration"],
                    properties: {
                        name: {
                            type: "string",
                            example: "Premium Monthly Plan"
                        },
                        price: {
                            type: "number",
                            example: 999
                        },
                        duration: {
                            type: "integer",
                            example: 30,
                            description: "Plan duration in days"
                        }
                    }
                },

                PlanResponse: {
                    type: "object",
                    properties: {
                        id: {
                            type: "string",
                            format: "uuid",
                            example: "550e8400-e29b-41d4-a716-446655440000"
                        },
                        gymId: {
                            type: "string",
                            format: "uuid",
                            example: "7d3e8c1a-2f64-4d6d-9f2b-123456789abc"
                        },
                        name: {
                            type: "string",
                            example: "Premium Monthly Plan"
                        },
                        price: {
                            type: "number",
                            example: 999
                        },
                        duration: {
                            type: "integer",
                            example: 30
                        },
                        createdAt: {
                            type: "string",
                            format: "date-time",
                            example: "2026-09-29T10:30:00.000Z"
                        }
                    }
                },
                MessageResponse: {
                    type: "object",
                    properties: {
                        message: {
                            type: "string",
                            example: "User successfully logged out"
                        }
                    }
                },
                SubscriptionResponse: {
                    type: "object",
                    required: ["id", "userId", "gymId", "planId", "status", "createdAt", "startDate", "endDate"],
                    properties: {
                        id: {
                            type: "string",
                            format: "uuid",
                            example: "550e8400-e29b-41d4-a716-446655440000"
                        },
                        userId: {
                            type: "string",
                            format: "uuid",
                            example: "7d3e8c1a-2f64-4d6d-9f2b-123456789abc"
                        },
                        gymId: {
                            type: "string",
                            format: "uuid",
                            example: "4a7d8b2c-91e3-4f56-a789-123456789abc"
                        },
                        planId: {
                            type: "string",
                            format: "uuid",
                            example: "9f2c1d4e-6a73-4b85-b921-123456789abc"
                        },
                        createdAt: {
                            type: "string",
                            format: "date-time",
                            example: "2026-09-29T10:30:00.000Z"
                        },
                        startDate: {
                            type: "string",
                            format: "date-time",
                            example: "2026-09-30T10:00:00.000Z"
                        },
                        endDate: {
                            type: "string",
                            format: "date-time",
                            example: "2026-10-30T10:00:00.000Z"
                        },
                        status: {
                            type: "string",
                            enum: ["ACTIVE", "EXPIRE", "CANCELLED"],
                            example: "ACTIVE"
                        }
                    }
                },
                GymSubscriptionResponse: {
                    type: "object",
                    required: ["id", "gymId", "planId", "userId", "status", "createdAt", "startDate", "endDate", "member", "plan"],
                    properties: {
                        id: { type: "string", format: "uuid" },
                        gymId: { type: "string", format: "uuid" },
                        planId: { type: "string", format: "uuid" },
                        userId: { type: "string", format: "uuid" },
                        status: { type: "string", enum: ["ACTIVE", "EXPIRE", "CANCELLED"], description: "Effective status; ended ACTIVE records are returned as EXPIRE." },
                        createdAt: { type: "string", format: "date-time" },
                        startDate: { type: "string", format: "date-time" },
                        endDate: { type: "string", format: "date-time" },
                        member: {
                            type: "object",
                            required: ["id", "name", "email"],
                            properties: {
                                id: { type: "string", format: "uuid" },
                                name: { type: "string", nullable: true },
                                email: { type: "string", format: "email" },
                            },
                        },
                        plan: {
                            type: "object",
                            required: ["id", "name", "duration", "price"],
                            properties: {
                                id: { type: "string", format: "uuid" },
                                name: { type: "string" },
                                duration: { type: "integer" },
                                price: { type: "number", description: "Listed plan price; not a payment amount." },
                            },
                        },
                    },
                },
                ExerciseRequest: {
                    type: "object",
                    required: ["name"],
                    properties: {
                        name: {
                            type: "string",
                            example: "Bench Press"
                        }
                    }
                },

                ExerciseResponse: {
                    type: "object",
                    properties: {
                        id: {
                            type: "string",
                            format: "uuid",
                            example: "550e8400-e29b-41d4-a716-446655440000"
                        },
                        name: {
                            type: "string",
                            example: "Bench Press"
                        },
                        gymId: {
                            type: "string",
                            format: "uuid",
                            example: "7d3e8c1a-2f64-4d6d-9f2b-123456789abc"
                        }
                    }
                },
                WorkoutLogRequest: {
                    type: "object",
                    required: ["exerciseId", "sets", "reps", "weight"],
                    properties: {
                        exerciseId: {
                            type: "string",
                            format: "uuid",
                            example: "550e8400-e29b-41d4-a716-446655440000"
                        },
                        sets: {
                            type: "integer",
                            example: 3
                        },
                        reps: {
                            type: "integer",
                            example: 10
                        },
                        weight: {
                            type: "number",
                            example: 60
                        }
                    }
                },

                CreateWorkoutRequest: {
                    type: "object",
                    required: ["logs"],
                    properties: {
                        logs: {
                            type: "array",
                            items: {
                                $ref: "#/components/schemas/WorkoutLogRequest"
                            }
                        }
                    }
                },

                WorkoutLogResponse: {
                    type: "object",
                    properties: {
                        id: {
                            type: "string",
                            format: "uuid",
                            example: "9f2c1d4e-6a73-4b85-b921-123456789abc"
                        },
                        exerciseId: {
                            type: "string",
                            format: "uuid",
                            example: "550e8400-e29b-41d4-a716-446655440000"
                        },
                        sets: {
                            type: "integer",
                            example: 3
                        },
                        reps: {
                            type: "integer",
                            example: 10
                        },
                        weight: {
                            type: "number",
                            example: 60
                        },
                        Exercise: {
                            $ref: "#/components/schemas/ExerciseResponse"
                        }
                    }
                },

                WorkoutResponse: {
                    type: "object",
                    properties: {
                        id: {
                            type: "string",
                            format: "uuid",
                            example: "7d3e8c1a-2f64-4d6d-9f2b-123456789abc"
                        },
                        userId: {
                            type: "string",
                            format: "uuid",
                            example: "8a4c2f91-7e63-4b85-a129-123456789abc"
                        },
                        gymId: {
                            type: "string",
                            format: "uuid",
                            example: "4a7d8b2c-91e3-4f56-a789-123456789abc"
                        },
                        createdAt: {
                            type: "string",
                            format: "date-time",
                            example: "2026-09-30T10:30:00.000Z"
                        },
                        WorkoutLog: {
                            type: "array",
                            items: {
                                $ref: "#/components/schemas/WorkoutLogResponse"
                            }
                        },
                    },
                },
                ProgressRequest: {
                    type: "object",
                    required: ["weight", "bodyFat"],
                    properties: {
                        weight: {
                            type: "number",
                            format: "float",
                            minimum: 0,
                            example: 78
                        },
                        bodyFat: {
                            type: "number",
                            format: "float",
                            minimum: 0,
                            maximum: 100,
                            example: 17.5
                        },
                        notes: {
                            type: "string",
                            maxLength: 500,
                            example: "Started tracking progress"
                        },
                        image: {
                            type: "string",
                            format: "binary",
                            description: "Optional progress image"
                        }
                    }
                },

                ProgressPhotoResponse: {
                    type: "object",
                    properties: {
                        url: {
                            type: "string",
                            format: "uri",
                            example: "https://res.cloudinary.com/example/image/upload/progress.jpg"
                        },
                        publicId: {
                            type: "string",
                            example: "smart-gym/progress/abc123"
                        }
                    }
                },

                ProgressResponse: {
                    type: "object",
                    properties: {
                        id: {
                            type: "string",
                            format: "uuid",
                            example: "550e8400-e29b-41d4-a716-446655440000"
                        },
                        userId: {
                            type: "string",
                            format: "uuid",
                            example: "7d3e8c1a-2f64-4d6d-9f2b-123456789abc"
                        },
                        gymId: {
                            type: "string",
                            format: "uuid",
                            example: "4a7d8b2c-91e3-4f56-a789-123456789abc"
                        },
                        weight: {
                            type: "number",
                            example: 78
                        },
                        bodyFat: {
                            type: "number",
                            example: 17.5
                        },
                        notes: {
                            type: "string",
                            nullable: true,
                            example: "Started tracking progress"
                        },
                        createdAt: {
                            type: "string",
                            format: "date-time",
                            example: "2026-10-01T10:30:00.000Z"
                        },
                        ProgressPhoto: {
                            type: "array",
                            items: {
                                $ref: "#/components/schemas/ProgressPhotoResponse"
                            }
                        }
                    }
                }
            },
        },
    },

    apis: ["./src/routes/*.js"],
};

const swaggerSpec = swaggerJsdoc({
    ...options,
    failOnErrors: true,
});

module.exports = swaggerSpec;
