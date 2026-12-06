const request = require("supertest");
const { randomUUID } = require("crypto");
const app = require("../app");
const prisma = require("../config/db");

const createdUserIds = new Set();
const createdGymIds = new Set();
const createdPlanIds = new Set();

const registerAndLogin = async () => {
    const email = `plan_list_${randomUUID()}@example.com`;
    const password = "password123";
    const registerResponse = await request(app)
        .post("/api/auth/register")
        .send({ email, password });

    if (registerResponse.body.user?.id) createdUserIds.add(registerResponse.body.user.id);
    expect(registerResponse.statusCode).toBe(201);

    const loginResponse = await request(app)
        .post("/api/auth/login")
        .send({ email, password });
    expect(loginResponse.statusCode).toBe(200);

    return {
        id: registerResponse.body.user.id,
        cookies: loginResponse.headers["set-cookie"],
    };
};

const createGym = async (cookies) => {
    const response = await request(app)
        .post("/api/gym/")
        .set("Cookie", cookies)
        .send({ name: `Plan Test Gym ${randomUUID()}`, location: "Test location" });

    if (response.body.data?.id) createdGymIds.add(response.body.data.id);
    expect(response.statusCode).toBe(201);
    return response.body.data.id;
};

const createPlan = async (cookies, gymId, label) => {
    const response = await request(app)
        .post(`/api/gym/${gymId}/plans`)
        .set("Cookie", cookies)
        .send({ name: `${label} ${randomUUID()}`, price: 999, duration: 30 });

    if (response.body.plan?.id) createdPlanIds.add(response.body.plan.id);
    expect(response.statusCode).toBe(201);
    return response.body.plan;
};

const addMembership = (userId, gymId, role) => prisma.membership.create({
    data: { userId, gymId, role },
});

afterEach(async () => {
    const userIds = [...createdUserIds];
    const gymIds = [...createdGymIds];
    const planIds = [...createdPlanIds];
    const membershipFilters = [];

    if (userIds.length) membershipFilters.push({ userId: { in: userIds } });
    if (gymIds.length) membershipFilters.push({ gymId: { in: gymIds } });

    try {
        if (planIds.length) {
            await prisma.plan.deleteMany({ where: { id: { in: planIds } } });
            expect(await prisma.plan.count({ where: { id: { in: planIds } } })).toBe(0);
        }

        if (membershipFilters.length) {
            await prisma.membership.deleteMany({ where: { OR: membershipFilters } });
            expect(await prisma.membership.count({ where: { OR: membershipFilters } })).toBe(0);
        }

        if (gymIds.length) {
            await prisma.gym.deleteMany({ where: { id: { in: gymIds } } });
            expect(await prisma.gym.count({ where: { id: { in: gymIds } } })).toBe(0);
        }

        if (userIds.length) {
            await prisma.user.deleteMany({ where: { id: { in: userIds } } });
            expect(await prisma.user.count({ where: { id: { in: userIds } } })).toBe(0);
        }
    } finally {
        createdUserIds.clear();
        createdGymIds.clear();
        createdPlanIds.clear();
    }
});

describe("GET /api/gym/:gymId/plans", () => {
    test("OWNER can list only the selected gym's plans, newest first", async () => {
        const owner = await registerAndLogin();
        const gymId = await createGym(owner.cookies);
        const otherGymId = await createGym(owner.cookies);
        const olderPlan = await createPlan(owner.cookies, gymId, "Older plan");
        const newerPlan = await createPlan(owner.cookies, gymId, "Newer plan");
        const unrelatedPlan = await createPlan(owner.cookies, otherGymId, "Other gym plan");

        await prisma.plan.update({ where: { id: olderPlan.id }, data: { createdAt: new Date("2024-01-01T00:00:00.000Z") } });
        await prisma.plan.update({ where: { id: newerPlan.id }, data: { createdAt: new Date("2025-01-01T00:00:00.000Z") } });

        const response = await request(app)
            .get(`/api/gym/${gymId}/plans`)
            .set("Cookie", owner.cookies);

        expect(response.statusCode).toBe(200);
        expect(response.body.message).toBe("Plans fetched successfully");
        expect(response.body.data.map((plan) => plan.id)).toEqual([newerPlan.id, olderPlan.id]);
        expect(response.body.data.map((plan) => plan.id)).not.toContain(unrelatedPlan.id);
        expect(Object.keys(response.body.data[0]).sort()).toEqual(["createdAt", "duration", "gymId", "id", "name", "price"]);
    });

    test.each(["TRAINER", "MEMBER"])("gym role %s can view plans", async (role) => {
        const owner = await registerAndLogin();
        const gymId = await createGym(owner.cookies);
        const plan = await createPlan(owner.cookies, gymId, `${role} visible plan`);
        const visitor = await registerAndLogin();
        await addMembership(visitor.id, gymId, role);

        const response = await request(app)
            .get(`/api/gym/${gymId}/plans`)
            .set("Cookie", visitor.cookies);

        expect(response.statusCode).toBe(200);
        expect(response.body.data.map((item) => item.id)).toEqual([plan.id]);
    });

    test("rejects a user without a membership in the gym", async () => {
        const owner = await registerAndLogin();
        const gymId = await createGym(owner.cookies);
        const visitor = await registerAndLogin();

        const response = await request(app)
            .get(`/api/gym/${gymId}/plans`)
            .set("Cookie", visitor.cookies);

        expect(response.statusCode).toBe(403);
        expect(response.body.message).toBe("You are not a member of this gym");
    });

    test("rejects an invalid gym ID", async () => {
        const owner = await registerAndLogin();

        const response = await request(app)
            .get("/api/gym/not-a-uuid/plans")
            .set("Cookie", owner.cookies);

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe("Invalid gym ID");
    });

    test("returns an empty data array when the gym has no plans", async () => {
        const owner = await registerAndLogin();
        const gymId = await createGym(owner.cookies);

        const response = await request(app)
            .get(`/api/gym/${gymId}/plans`)
            .set("Cookie", owner.cookies);

        expect(response.statusCode).toBe(200);
        expect(response.body).toEqual({ message: "Plans fetched successfully", data: [] });
    });

    test("requires the existing authentication cookie", async () => {
        const response = await request(app).get(`/api/gym/${randomUUID()}/plans`);

        expect(response.statusCode).toBe(401);
        expect(response.body.message).toBe("Authentication required");
    });
});
