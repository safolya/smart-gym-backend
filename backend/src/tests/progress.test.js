const request = require("supertest");
const app = require("../app");
const prisma = require("../config/db");
const redis = require("../config/redis");

const PASSWORD = "password123";

const unique = () =>
    `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

const createCleanupTracker = () => ({
    userIds: new Set(),
    gymIds: new Set(),
    progressIds: new Set(),
});

const cleanupTrackedProgressRecords = async (tracker) => {
    const progressIds = [...tracker.progressIds];
    const userIds = [...tracker.userIds];
    const gymIds = [...tracker.gymIds];
    const membershipScope = [];
    if (userIds.length) membershipScope.push({ userId: { in: userIds } });
    if (gymIds.length) membershipScope.push({ gymId: { in: gymIds } });

    // Remove only fixture rows tracked by the two Redis-independence tests,
    // respecting the ProgressPhoto -> ProgressLog foreign-key dependency.
    if (progressIds.length) {
        await prisma.progressPhoto.deleteMany({ where: { progressId: { in: progressIds } } });
        await prisma.progressLog.deleteMany({ where: { id: { in: progressIds } } });
        expect(await prisma.progressPhoto.count({ where: { progressId: { in: progressIds } } })).toBe(0);
        expect(await prisma.progressLog.count({ where: { id: { in: progressIds } } })).toBe(0);
    }
    if (membershipScope.length) {
        await prisma.membership.deleteMany({ where: { OR: membershipScope } });
        expect(await prisma.membership.count({ where: { OR: membershipScope } })).toBe(0);
    }
    if (gymIds.length) {
        await prisma.gym.deleteMany({ where: { id: { in: gymIds } } });
        expect(await prisma.gym.count({ where: { id: { in: gymIds } } })).toBe(0);
    }
    if (userIds.length) {
        await prisma.profile.deleteMany({ where: { userId: { in: userIds } } });
        await prisma.user.deleteMany({ where: { id: { in: userIds } } });
        expect(await prisma.profile.count({ where: { userId: { in: userIds } } })).toBe(0);
        expect(await prisma.user.count({ where: { id: { in: userIds } } })).toBe(0);
    }
};

const registerAndLogin = async (prefix, tracker) => {

    const email = `${prefix}_${unique()}@gmail.com`;

    const registerResponse = await request(app)
        .post("/api/auth/register")
        .send({
            email,
            password: PASSWORD,
        });

    expect(registerResponse.statusCode).toBe(201);
    if (registerResponse.body.user?.id) tracker?.userIds.add(registerResponse.body.user.id);


    const loginResponse = await request(app)
        .post("/api/auth/login")
        .send({
            email,
            password: PASSWORD,
        });

    expect(loginResponse.statusCode).toBe(200);

    expect(
        loginResponse.headers["set-cookie"]
    ).toBeDefined();


    return loginResponse.headers["set-cookie"];
};


const createGym = async (cookie, prefix = "Progress Gym", tracker) => {

    const response = await request(app)
        .post("/api/gym/")
        .set("Cookie", cookie)
        .send({
            name: `${prefix} ${unique()}`,
            location: "Kolkata",
        });


    expect(response.statusCode).toBe(201);
    if (response.body.data?.id) tracker?.gymIds.add(response.body.data.id);

    return response.body.data;
};


const addProgress = async (
    cookie,
    gymId,
    data = {},
    tracker
) => {

    const response = await request(app)
        .post(`/api/gym/${gymId}/progress`)
        .set("Cookie", cookie)
        .send({
            weight: 75,
            bodyFat: 18,
            notes: "Good progress",
            ...data,
        });
    if (response.body.data?.id) tracker?.progressIds.add(response.body.data.id);
    return response;
};


describe("Progress API", () => {

    // Restore the Redis spies used by the temporary Redis-independence checks.
    afterEach(() => {
        jest.restoreAllMocks();
    });


    test(
        "should reject adding progress without authentication",
        async () => {

            const response = await request(app)
                .post(
                    "/api/gym/00000000-0000-0000-0000-000000000000/progress"
                )
                .send({
                    weight: 75,
                    bodyFat: 18,
                });


            expect(response.statusCode).toBe(401);

            expect(
                response.body
            ).toHaveProperty("message");
        }
    );


    test(
        "should successfully add progress",
        async () => {

            const cookie =
                await registerAndLogin("progress_create");

            const gym =
                await createGym(cookie);


            const response =
                await addProgress(
                    cookie,
                    gym.id,
                    {
                        weight: 78,
                        bodyFat: 17.5,
                        notes: "Started tracking progress",
                    }
                );


            expect(response.statusCode).toBe(200);

            expect(response.body).toHaveProperty(
                "message",
                "Succesfull"
            );

            expect(response.body).toHaveProperty("data");


            expect(
                response.body.data
            ).toHaveProperty("id");


            expect(
                response.body.data.userId
            ).toBeTruthy();


            expect(
                response.body.data.gymId
            ).toBe(gym.id);


            expect(
                Number(response.body.data.weight)
            ).toBe(78);


            expect(
                Number(response.body.data.bodyFat)
            ).toBe(17.5);


            expect(
                response.body.data.notes
            ).toBe("Started tracking progress");


            expect(
                Array.isArray(
                    response.body.data.ProgressPhoto
                )
            ).toBe(true);


            expect(
                response.body.data.ProgressPhoto
            ).toHaveLength(0);
        }
    );


    test(
        "should reject invalid progress data",
        async () => {

            const cookie =
                await registerAndLogin("progress_invalid");

            const gym =
                await createGym(cookie);


            const response =
                await addProgress(
                    cookie,
                    gym.id,
                    {
                        weight: -10,
                        bodyFat: 150,
                    }
                );


            expect(response.statusCode).toBe(400);

            expect(
                response.body
            ).toHaveProperty("message");
        }
    );


    test(
        "should reject progress with missing required fields",
        async () => {

            const cookie =
                await registerAndLogin("progress_missing");

            const gym =
                await createGym(cookie);


            const response = await request(app)
                .post(
                    `/api/gym/${gym.id}/progress`
                )
                .set("Cookie", cookie)
                .send({
                    notes: "Missing weight and body fat",
                });


            expect(response.statusCode).toBe(400);

            expect(
                response.body
            ).toHaveProperty("message");
        }
    );


    test(
        "should reject progress creation for a non-member",
        async () => {

            const ownerCookie =
                await registerAndLogin(
                    "progress_gym_owner"
                );

            const gym =
                await createGym(ownerCookie);


            const nonMemberCookie =
                await registerAndLogin(
                    "progress_nonmember"
                );


            const response =
                await addProgress(
                    nonMemberCookie,
                    gym.id
                );


            expect(response.statusCode).toBe(403);


            expect(
                response.body
            ).toHaveProperty(
                "message",
                "You are not a member of this gym"
            );
        }
    );


    test(
        "should reject fetching progress without authentication",
        async () => {

            const response = await request(app)
                .get(
                    "/api/gym/00000000-0000-0000-0000-000000000000/getProgress"
                );


            expect(response.statusCode).toBe(401);

            expect(
                response.body
            ).toHaveProperty("message");
        }
    );


    test(
        "should fetch the authenticated user's progress",
        async () => {

            const cookie =
                await registerAndLogin(
                    "progress_fetch"
                );

            const gym =
                await createGym(cookie);


            const firstProgress =
                await addProgress(
                    cookie,
                    gym.id,
                    {
                        weight: 80,
                        bodyFat: 20,
                        notes: "First entry",
                    }
                );


            const secondProgress =
                await addProgress(
                    cookie,
                    gym.id,
                    {
                        weight: 78,
                        bodyFat: 18,
                        notes: "Second entry",
                    }
                );


            expect(firstProgress.statusCode).toBe(200);
            expect(secondProgress.statusCode).toBe(200);


            const response = await request(app)
                .get(
                    `/api/gym/${gym.id}/getProgress`
                )
                .set("Cookie", cookie);


            expect(response.statusCode).toBe(200);


            expect(
                response.body
            ).toHaveProperty(
                "message",
                "Succesfull"
            );


            expect(
                Array.isArray(response.body.data)
            ).toBe(true);


            expect(
                response.body.data
            ).toHaveLength(2);


            expect(
                Number(
                    response.body.data[0].weight
                )
            ).toBe(80);


            expect(
                Number(
                    response.body.data[1].weight
                )
            ).toBe(78);


            expect(
                response.body.data[0]
            ).toHaveProperty(
                "ProgressPhoto"
            );
        }
    );


    test(
        "should not return another user's progress",
        async () => {

            const ownerCookie =
                await registerAndLogin(
                    "progress_scope_owner"
                );

            const gym =
                await createGym(
                    ownerCookie,
                    "Progress Scope Gym"
                );


            const memberEmail =
                `progress_scope_member_${unique()}@gmail.com`;


            const registerMember =
                await request(app)
                    .post("/api/auth/register")
                    .send({
                        email: memberEmail,
                        password: PASSWORD,
                    });


            expect(
                registerMember.statusCode
            ).toBe(201);


            const memberLogin =
                await request(app)
                    .post("/api/auth/login")
                    .send({
                        email: memberEmail,
                        password: PASSWORD,
                    });


            expect(
                memberLogin.statusCode
            ).toBe(200);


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


            const ownerProgress =
                await addProgress(
                    ownerCookie,
                    gym.id,
                    {
                        weight: 82,
                        bodyFat: 21,
                        notes: "Owner progress",
                    }
                );


            const memberProgress =
                await addProgress(
                    memberCookie,
                    gym.id,
                    {
                        weight: 70,
                        bodyFat: 15,
                        notes: "Member progress",
                    }
                );


            expect(
                ownerProgress.statusCode
            ).toBe(200);


            expect(
                memberProgress.statusCode
            ).toBe(200);


            const ownerResponse =
                await request(app)
                    .get(
                        `/api/gym/${gym.id}/getProgress`
                    )
                    .set(
                        "Cookie",
                        ownerCookie
                    );


            expect(
                ownerResponse.statusCode
            ).toBe(200);


            expect(
                ownerResponse.body.data
            ).toHaveLength(1);


            expect(
                Number(
                    ownerResponse.body.data[0].weight
                )
            ).toBe(82);


            expect(
                ownerResponse.body.data[0].notes
            ).toBe("Owner progress");
        }
    );


    test(
        "should fetch weight trend correctly",
        async () => {

            const cookie =
                await registerAndLogin(
                    "progress_trend"
                );

            const gym =
                await createGym(cookie);


            await addProgress(
                cookie,
                gym.id,
                {
                    weight: 82,
                    bodyFat: 20,
                    notes: "Week 1",
                }
            );


            await addProgress(
                cookie,
                gym.id,
                {
                    weight: 80,
                    bodyFat: 19,
                    notes: "Week 2",
                }
            );


            await addProgress(
                cookie,
                gym.id,
                {
                    weight: 78,
                    bodyFat: 18,
                    notes: "Week 3",
                }
            );


            const response =
                await request(app)
                    .get(
                        `/api/gym/${gym.id}/weightTrend`
                    )
                    .set(
                        "Cookie",
                        cookie
                    );


            expect(
                response.statusCode
            ).toBe(200);


            expect(
                response.body
            ).toHaveProperty(
                "message",
                "Succesfull"
            );


            expect(
                Array.isArray(response.body.data)
            ).toBe(true);


            expect(
                response.body.data
            ).toHaveLength(3);


            expect(
                Number(
                    response.body.data[0].weight
                )
            ).toBe(82);


            expect(
                Number(
                    response.body.data[1].weight
                )
            ).toBe(80);


            expect(
                Number(
                    response.body.data[2].weight
                )
            ).toBe(78);


            expect(
                response.body.data[0]
            ).toHaveProperty("date");


            expect(
                response.body.data[1]
            ).toHaveProperty("date");


            expect(
                response.body.data[2]
            ).toHaveProperty("date");
        }
    );


    // Regression: Redis may be configured for queues, but progress history no
    // longer reads or writes it; a cache failure cannot fail this endpoint.
    test("should fetch progress history directly without Redis", async () => {
        const tracker = createCleanupTracker();
        const redisGet = jest.spyOn(redis, "get").mockRejectedValue(new Error("Redis unavailable"));
        const redisSet = jest.spyOn(redis, "set").mockRejectedValue(new Error("Redis unavailable"));
        try {
            const cookie = await registerAndLogin("progress_no_redis_read", tracker);
            const gym = await createGym(cookie, "Progress Gym", tracker);
            await addProgress(cookie, gym.id, { weight: 75, bodyFat: 18, notes: "Direct database read" }, tracker);

            const response = await request(app)
                .get(`/api/gym/${gym.id}/getProgress`)
                .set("Cookie", cookie);

            expect(response.statusCode).toBe(200);
            expect(response.body.data).toHaveLength(1);
            expect(response.body.data[0].notes).toBe("Direct database read");
            expect(redisGet).not.toHaveBeenCalled();
            expect(redisSet).not.toHaveBeenCalled();
        } finally {
            await cleanupTrackedProgressRecords(tracker);
        }
    });

    // Regression: a successful PostgreSQL insert is returned even if the old
    // Redis invalidation operation would have failed.
    test("should save progress without Redis cache invalidation", async () => {
        const tracker = createCleanupTracker();
        const redisDelete = jest.spyOn(redis, "del").mockRejectedValue(new Error("Redis unavailable"));
        try {
            const cookie = await registerAndLogin("progress_no_redis_delete", tracker);
            const gym = await createGym(cookie, "Progress Gym", tracker);

            const response = await addProgress(cookie, gym.id, {
                weight: 77,
                bodyFat: 17,
                notes: "Database write without cache invalidation",
            }, tracker);

            expect(response.statusCode).toBe(200);
            expect(response.body.data.id).toBeTruthy();
            expect(await prisma.progressLog.findUnique({ where: { id: response.body.data.id } })).not.toBeNull();
            expect(redisDelete).not.toHaveBeenCalled();
        } finally {
            await cleanupTrackedProgressRecords(tracker);
        }
    });

    test("should reject non-image file upload", async () => {
    const cookie = await registerAndLogin("progress_invalid_file");
    const gym = await createGym(cookie);

    const response = await request(app)
        .post(`/api/gym/${gym.id}/progress`)
        .set("Cookie", cookie)
        .field("weight", "70")
        .attach(
            "image",
            Buffer.from("This is not an image"),
            {
                filename: "test.pdf",
                contentType: "application/pdf",
            }
        );

    expect(response.statusCode).toBe(400);
    expect(response.body).toHaveProperty(
        "message",
        "Only JPEG, PNG, and WebP images are allowed"
    );
});

});
