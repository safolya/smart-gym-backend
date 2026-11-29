const request = require("supertest");
const { randomUUID } = require("crypto");
const app = require("../app");
const prisma = require("../config/db");

const createUser = async () => {
    const email = `subscription_${randomUUID()}@gmail.com`;
    const password = "password123";

    const response = await request(app)
        .post("/api/auth/register")
        .send({
            email,
            password,
        });

    expect(response.statusCode).toBe(201);

    return { email, password };
};

const loginUser = async (email, password) => {
    const response = await request(app)
        .post("/api/auth/login")
        .send({
            email,
            password,
        });

    expect(response.statusCode).toBe(200);

    return response.headers["set-cookie"];
};

const createGym = async (cookies) => {
    const response = await request(app)
        .post("/api/gym/")
        .set("Cookie", cookies)
        .send({
            name: `Subscription Gym ${randomUUID()}`,
            location: "Kolkata",
        });

    expect(response.statusCode).toBe(201);

    return response.body.data.id;
};

const createPlan = async (gymId, cookies) => {
    const response = await request(app)
        .post(`/api/gym/${gymId}/plans`)
        .set("Cookie", cookies)
        .send({
            name: `Monthly Plan ${randomUUID()}`,
            price: 999,
            duration: 30,
        });

    expect(response.statusCode).toBe(201);

    return response.body.plan.id;
};

const createGymWithPlan = async () => {
    const owner = await createUser();

    const ownerCookies = await loginUser(
        owner.email,
        owner.password
    );

    const gymId = await createGym(ownerCookies);
    const planId = await createPlan(gymId, ownerCookies);

    return {
        owner,
        ownerCookies,
        gymId,
        planId,
    };
};


describe("Subscription API", () => {

    test("should reject subscription without authentication", async () => {
        const gymId = randomUUID();
        const planId = randomUUID();

        const response = await request(app)
            .post(`/api/gym/${gymId}/subscribe/${planId}`);

        expect(response.statusCode).toBe(401);
        expect(response.body).toHaveProperty("message");
    });


    test("should successfully create a subscription", async () => {
        const { gymId, planId } = await createGymWithPlan();

        const member = await createUser();

        const memberCookies = await loginUser(
            member.email,
            member.password
        );

        const response = await request(app)
            .post(`/api/gym/${gymId}/subscribe/${planId}`)
            .set("Cookie", memberCookies);

        expect(response.statusCode).toBe(201);

        expect(response.body).toHaveProperty("id");
        expect(response.body).toHaveProperty(
            "userId"
        );
        expect(response.body).toHaveProperty(
            "gymId",
            gymId
        );
        expect(response.body).toHaveProperty(
            "planId",
            planId
        );
        expect(response.body).toHaveProperty(
            "status",
            "ACTIVE"
        );
        expect(response.body).toHaveProperty("startDate");
        expect(response.body).toHaveProperty("endDate");
    });


    test("should create membership automatically when subscribing", async () => {
        const { gymId, planId } = await createGymWithPlan();

        const member = await createUser();

        const memberCookies = await loginUser(
            member.email,
            member.password
        );

        const response = await request(app)
            .post(`/api/gym/${gymId}/subscribe/${planId}`)
            .set("Cookie", memberCookies);

        expect(response.statusCode).toBe(201);

        const membership = await prisma.membership.findFirst({
            where: {
                userId: response.body.userId,
                gymId,
            },
        });

        expect(membership).not.toBeNull();
        expect(membership.role).toBe("MEMBER");
    });


    test("should reject subscription when plan does not exist", async () => {
        const { gymId } = await createGymWithPlan();

        const member = await createUser();

        const memberCookies = await loginUser(
            member.email,
            member.password
        );

        const response = await request(app)
            .post(`/api/gym/${gymId}/subscribe/${randomUUID()}`)
            .set("Cookie", memberCookies);

        expect(response.statusCode).toBe(404);
        expect(response.body).toHaveProperty("message");
        expect(response.body.message).toBe("No Plan found");
    });


    test("should reject subscription when plan belongs to another gym", async () => {
        const firstGym = await createGymWithPlan();
        const secondGym = await createGymWithPlan();

        const member = await createUser();

        const memberCookies = await loginUser(
            member.email,
            member.password
        );

        const response = await request(app)
            .post(
                `/api/gym/${firstGym.gymId}/subscribe/${secondGym.planId}`
            )
            .set("Cookie", memberCookies);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("message");
        expect(response.body.message).toBe(
            "Invalid Plan for this gym"
        );
    });


    test("should reject duplicate active subscription", async () => {
        const { gymId, planId } = await createGymWithPlan();

        const member = await createUser();

        const memberCookies = await loginUser(
            member.email,
            member.password
        );

        const firstResponse = await request(app)
            .post(`/api/gym/${gymId}/subscribe/${planId}`)
            .set("Cookie", memberCookies);

        expect(firstResponse.statusCode).toBe(201);

        const secondResponse = await request(app)
            .post(`/api/gym/${gymId}/subscribe/${planId}`)
            .set("Cookie", memberCookies);

        expect(secondResponse.statusCode).toBe(409);
        expect(secondResponse.body).toHaveProperty("message");
        expect(secondResponse.body.message).toBe(
            "Already have active subscription"
        );
    });


    test("should reject invalid subscription parameters", async () => {
        const member = await createUser();

        const memberCookies = await loginUser(
            member.email,
            member.password
        );

        const response = await request(app)
            .post("/api/gym/not-a-uuid/subscribe/not-a-uuid")
            .set("Cookie", memberCookies);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("message");
    });

    test(
    "should allow only one active subscription during concurrent requests",
    async () => {
        // 1. Create gym owner, gym and plan
        const { gymId, planId } = await createGymWithPlan();

        // 2. Create a new member
        const member = await createUser();

        const memberCookies = await loginUser(
            member.email,
            member.password
        );

        // 3. Join the gym
        const joinResponse = await request(app)
            .post(`/api/gym/${gymId}/join`)
            .set("Cookie", memberCookies)
            .send();

        expect([200, 201]).toContain(joinResponse.statusCode);

        // 4. Send two subscription requests simultaneously
        const [responseOne, responseTwo] = await Promise.all([
            request(app)
                .post(`/api/gym/${gymId}/subscribe/${planId}`)
                .set("Cookie", memberCookies),

            request(app)
                .post(`/api/gym/${gymId}/subscribe/${planId}`)
                .set("Cookie", memberCookies),
        ]);

        // 5. Exactly one request must succeed
        const statuses = [
            responseOne.statusCode,
            responseTwo.statusCode,
        ].sort((a, b) => a - b);

        expect(statuses).toEqual([201, 409]);

        // 6. Find the member in the database
        const memberRecord = await prisma.user.findUnique({
            where: {
                email: member.email,
            },
            select: {
                id: true,
            },
        });

        expect(memberRecord).not.toBeNull();

        // 7. Verify only one active subscription exists
        const activeSubscriptions =
            await prisma.subscription.count({
                where: {
                    userId: memberRecord.id,
                    gymId,
                    status: "ACTIVE",
                },
            });

        expect(activeSubscriptions).toBe(1);
    },
    30000
);

});