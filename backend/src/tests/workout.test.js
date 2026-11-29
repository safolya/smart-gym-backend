const request = require("supertest");
const app = require("../app");
const prisma = require("../config/db");

const PASSWORD = "password123";

const unique = () =>
    `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

const registerAndLogin = async (prefix) => {
    const email = `${prefix}_${unique()}@gmail.com`;

    const registerResponse = await request(app)
        .post("/api/auth/register")
        .send({
            email,
            password: PASSWORD,
        });

    expect(registerResponse.statusCode).toBe(201);

    const loginResponse = await request(app)
        .post("/api/auth/login")
        .send({
            email,
            password: PASSWORD,
        });

    expect(loginResponse.statusCode).toBe(200);
    expect(loginResponse.headers["set-cookie"]).toBeDefined();

    return loginResponse.headers["set-cookie"];
};

const createGym = async (cookie, prefix = "Workout Gym") => {
    const response = await request(app)
        .post("/api/gym/")
        .set("Cookie", cookie)
        .send({
            name: `${prefix} ${unique()}`,
            location: "Kolkata",
        });

    expect(response.statusCode).toBe(201);

    return response.body.data;
};

const createExercise = async (gymId, name = "Bench Press") => {
    return prisma.exercise.create({
        data: {
            gymId,
            name: `${name} ${unique()}`,
        },
    });
};

describe("Workout API", () => {

    test("should reject workout creation without authentication", async () => {

        const response = await request(app)
            .post(
                "/api/gym/00000000-0000-0000-0000-000000000000/workout"
            )
            .send({
                logs: [],
            });

        expect(response.statusCode).toBe(401);
        expect(response.body).toHaveProperty("message");
    });


    test("should successfully create a workout with multiple logs", async () => {

        const ownerCookie =
            await registerAndLogin("workout_owner");

        const gym =
            await createGym(ownerCookie);

        const exerciseOne =
            await createExercise(gym.id, "Bench Press");

        const exerciseTwo =
            await createExercise(gym.id, "Squat");


        const response = await request(app)
            .post(`/api/gym/${gym.id}/workout`)
            .set("Cookie", ownerCookie)
            .send({
                logs: [
                    {
                        exerciseId: exerciseOne.id,
                        sets: 3,
                        reps: 10,
                        weight: 60,
                    },
                    {
                        exerciseId: exerciseTwo.id,
                        sets: 4,
                        reps: 8,
                        weight: 80,
                    },
                ],
                
            });


        expect(response.statusCode).toBe(201);

        expect(response.body).toHaveProperty(
            "message",
            "Successfull creating workout"
        );

        expect(response.body).toHaveProperty("data");

        expect(response.body.data.gymId).toBe(gym.id);

        expect(
            Array.isArray(response.body.data.WorkoutLog)
        ).toBe(true);

        expect(
            response.body.data.WorkoutLog
        ).toHaveLength(2);


        expect(
            response.body.data.WorkoutLog[0]
        ).toHaveProperty("exerciseId");


        expect(
            response.body.data.WorkoutLog[0].sets
        ).toBe(3);

        expect(
            response.body.data.WorkoutLog[0].reps
        ).toBe(10);

        expect(
            response.body.data.WorkoutLog[0].weight
        ).toBe(60);

        expect(
            response.body.data.WorkoutLog[0]
        ).toHaveProperty("Exercise");
    },30000);


    test("should reject invalid workout data", async () => {

        const ownerCookie =
            await registerAndLogin("workout_invalid");

        const gym =
            await createGym(ownerCookie);


        const response = await request(app)
            .post(`/api/gym/${gym.id}/workout`)
            .set("Cookie", ownerCookie)
            .send({
                logs: [
                    {
                        reps: 10,
                        weight: 50,
                    },
                ],
            });


        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("message");
    });


    test("should reject workout creation for a non-member", async () => {

        const ownerCookie =
            await registerAndLogin("workout_gym_owner");

        const gym =
            await createGym(ownerCookie);


        const nonMemberCookie =
            await registerAndLogin("workout_nonmember");


        const exercise =
            await createExercise(gym.id, "Deadlift");


        const response = await request(app)
            .post(`/api/gym/${gym.id}/workout`)
            .set("Cookie", nonMemberCookie)
            .send({
                logs: [
                    {
                        exerciseId: exercise.id,
                        sets: 3,
                        reps: 5,
                        weight: 100,
                    },
                ],
            });


        expect(response.statusCode).toBe(403);

        expect(response.body).toHaveProperty(
            "message",
            "You are not a member of this gym"
        );
    });

    test("should reject an exercise from another gym", async () => {

        const ownerCookie =
            await registerAndLogin("cross_gym_owner");

        const gymA =
            await createGym(ownerCookie, "Cross Gym A");

        const gymB =
            await createGym(ownerCookie, "Cross Gym B");

        const foreignExercise =
            await createExercise(
                gymB.id,
                "Foreign Exercise"
            );

        const response =
            await request(app)
                .post(`/api/gym/${gymA.id}/workout`)
                .set("Cookie", ownerCookie)
                .send({
                    logs: [
                        {
                            exerciseId: foreignExercise.id,
                            sets: 3,
                            reps: 10,
                            weight: 50,
                        },
                    ],
                });

        expect(response.statusCode).toBe(400);

        expect(response.body).toHaveProperty(
            "message",
            "One or more exercises do not belong to this gym"
        );

        expect(
            await prisma.workout.count({
                where: {
                    gymId: gymA.id,
                },
            })
        ).toBe(0);
    },30000);

    test("should reject fetching workouts without authentication", async () => {

        const response = await request(app).get(
            "/api/gym/00000000-0000-0000-0000-000000000000/workouts"
        );


        expect(response.statusCode).toBe(401);
        expect(response.body).toHaveProperty("message");
    });


    test("should fetch only the authenticated user's workouts", async () => {

        const ownerCookie =
            await registerAndLogin("workout_scope_owner");

        const gym =
            await createGym(
                ownerCookie,
                "Workout Scope Gym"
            );


        const exercise =
            await createExercise(
                gym.id,
                "Lat Pulldown"
            );


        const ownerWorkout = await request(app)
            .post(`/api/gym/${gym.id}/workout`)
            .set("Cookie", ownerCookie)
            .send({
                logs: [
                    {
                        exerciseId: exercise.id,
                        sets: 3,
                        reps: 12,
                        weight: 45,
                    },
                ],
            });


        expect(ownerWorkout.statusCode).toBe(201);


        const memberEmail =
            `workout_scope_member_${unique()}@gmail.com`;


        const memberRegister =
            await request(app)
                .post("/api/auth/register")
                .send({
                    email: memberEmail,
                    password: PASSWORD,
                });


        expect(memberRegister.statusCode).toBe(201);


        const memberLogin =
            await request(app)
                .post("/api/auth/login")
                .send({
                    email: memberEmail,
                    password: PASSWORD,
                });


        expect(memberLogin.statusCode).toBe(200);


        const memberCookie =
            memberLogin.headers["set-cookie"];


        const memberUser =
            await prisma.user.findUnique({
                where: {
                    email: memberEmail,
                },
            });


        expect(memberUser).toBeTruthy();


        await prisma.membership.create({
            data: {
                userId: memberUser.id,
                gymId: gym.id,
                role: "MEMBER",
            },
        });


        const memberWorkout =
            await request(app)
                .post(`/api/gym/${gym.id}/workout`)
                .set("Cookie", memberCookie)
                .send({
                    logs: [
                        {
                            exerciseId: exercise.id,
                            sets: 2,
                            reps: 10,
                            weight: 30,
                        },
                    ],
                });


        expect(memberWorkout.statusCode).toBe(201);


        const ownerResponse =
            await request(app)
                .get(`/api/gym/${gym.id}/workouts`)
                .set("Cookie", ownerCookie);


        expect(ownerResponse.statusCode).toBe(200);


        expect(ownerResponse.body).toHaveProperty(
            "message",
            "Workouts Fetch done"
        );


        expect(
            Array.isArray(ownerResponse.body.data)
        ).toBe(true);


        expect(
            ownerResponse.body.data
        ).toHaveLength(1);


        expect(
            ownerResponse.body.data[0].id
        ).toBe(ownerWorkout.body.data.id);


        expect(
            ownerResponse.body.data[0].userId
        ).toBe(ownerWorkout.body.data.userId);

    });

    test("should reject an invalid gym ID", async () => {
        const cookie = await registerAndLogin("invalid_gym_id");

        const response = await request(app)
            .get("/api/gym/not-a-valid-uuid/workouts")
            .set("Cookie", cookie);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty(
            "message",
            "Invalid gym ID"
        );
    });

});