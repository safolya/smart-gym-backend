const request = require("supertest");
const { randomUUID } = require("crypto");
const app = require("../app");
const prisma = require("../config/db");

const createdUserIds = new Set();
const createdGymIds = new Set();
const createdPlanIds = new Set();
const createdSubscriptionIds = new Set();

const createUser = async (label = "gym_subscriptions", platformRole = null) => {
    const email = `${label}_${randomUUID()}@example.com`;
    const password = "password123";
    const registerResponse = await request(app)
        .post("/api/auth/register")
        .send({ email, password });

    if (registerResponse.body.user?.id) createdUserIds.add(registerResponse.body.user.id);
    expect(registerResponse.statusCode).toBe(201);

    const id = registerResponse.body.user.id;
    if (platformRole) {
        await prisma.user.update({ where: { id }, data: { role: platformRole } });
    }

    const loginResponse = await request(app)
        .post("/api/auth/login")
        .send({ email, password });
    expect(loginResponse.statusCode).toBe(200);

    return { id, email, cookies: loginResponse.headers["set-cookie"] };
};

const createGym = async (owner, label = "Subscription Listing Gym") => {
    const response = await request(app)
        .post("/api/gym/")
        .set("Cookie", owner.cookies)
        .send({ name: `${label} ${randomUUID()}`, location: "Test location" });

    if (response.body.data?.id) createdGymIds.add(response.body.data.id);
    expect(response.statusCode).toBe(201);
    return response.body.data.id;
};

const createPlan = async (owner, gymId, label = "Subscription plan") => {
    const response = await request(app)
        .post(`/api/gym/${gymId}/plans`)
        .set("Cookie", owner.cookies)
        .send({ name: `${label} ${randomUUID()}`, price: 999, duration: 30 });

    if (response.body.plan?.id) createdPlanIds.add(response.body.plan.id);
    expect(response.statusCode).toBe(201);
    return response.body.plan;
};

const addMembership = (userId, gymId, role = "MEMBER") => prisma.membership.create({
    data: { userId, gymId, role },
});

const createSubscription = async ({ userId, gymId, planId, status = "ACTIVE", endDate, createdAt }) => {
    await prisma.membership.upsert({
        where: { userId_gymId: { userId, gymId } },
        update: {},
        create: { userId, gymId, role: "MEMBER" },
    });
    const subscription = await prisma.subscription.create({
        data: {
            userId,
            gymId,
            planId,
            status,
            startDate: new Date(Date.now() - 24 * 60 * 60 * 1000),
            endDate: endDate ?? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            ...(createdAt ? { createdAt } : {}),
        },
    });
    createdSubscriptionIds.add(subscription.id);
    return subscription;
};

const createOwnerGymAndPlan = async () => {
    const owner = await createUser("subscription_owner");
    const gymId = await createGym(owner);
    const plan = await createPlan(owner, gymId);
    return { owner, gymId, plan };
};

afterEach(async () => {
    const userIds = [...createdUserIds];
    const gymIds = [...createdGymIds];
    const planIds = [...createdPlanIds];
    const subscriptionIds = [...createdSubscriptionIds];
    const subscriptionFilters = [];
    const membershipFilters = [];
    const planFilters = [];

    if (subscriptionIds.length) subscriptionFilters.push({ id: { in: subscriptionIds } });
    if (userIds.length) {
        subscriptionFilters.push({ userId: { in: userIds } });
        membershipFilters.push({ userId: { in: userIds } });
    }
    if (gymIds.length) {
        subscriptionFilters.push({ gymId: { in: gymIds } });
        membershipFilters.push({ gymId: { in: gymIds } });
        planFilters.push({ gymId: { in: gymIds } });
    }
    if (planIds.length) planFilters.push({ id: { in: planIds } });
    if (planIds.length) subscriptionFilters.push({ planId: { in: planIds } });

    try {
        if (subscriptionFilters.length) {
            await prisma.subscription.deleteMany({ where: { OR: subscriptionFilters } });
            expect(await prisma.subscription.count({ where: { OR: subscriptionFilters } })).toBe(0);
        }

        if (membershipFilters.length) {
            await prisma.membership.deleteMany({ where: { OR: membershipFilters } });
            expect(await prisma.membership.count({ where: { OR: membershipFilters } })).toBe(0);
        }

        if (planFilters.length) {
            await prisma.plan.deleteMany({ where: { OR: planFilters } });
            expect(await prisma.plan.count({ where: { OR: planFilters } })).toBe(0);
        }

        if (userIds.length) {
            await prisma.profile.deleteMany({ where: { userId: { in: userIds } } });
            expect(await prisma.profile.count({ where: { userId: { in: userIds } } })).toBe(0);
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
        createdSubscriptionIds.clear();
    }
});

describe("GET /api/gym/:gymId/subscriptions", () => {
    test("OWNER can list subscriptions with related member and plan details", async () => {
        const { owner, gymId, plan } = await createOwnerGymAndPlan();
        const member = await createUser("listed_member");
        await prisma.profile.create({ data: { userId: member.id, name: "Jordan Member" } });
        const olderMember = await createUser("older_subscription_member");
        const olderSubscription = await createSubscription({
            userId: olderMember.id,
            gymId,
            planId: plan.id,
            createdAt: new Date("2025-01-01T00:00:00.000Z"),
        });
        const subscription = await createSubscription({
            userId: member.id,
            gymId,
            planId: plan.id,
            createdAt: new Date("2025-02-01T00:00:00.000Z"),
        });

        const response = await request(app)
            .get(`/api/gym/${gymId}/subscriptions`)
            .set("Cookie", owner.cookies);

        expect(response.statusCode).toBe(200);
        expect(response.body.message).toBe("Subscriptions fetched successfully");
        expect(response.body.data.map((item) => item.id)).toEqual([subscription.id, olderSubscription.id]);
        expect(response.body.data[0]).toEqual({
            id: subscription.id,
            gymId,
            userId: member.id,
            planId: plan.id,
            status: "ACTIVE",
            createdAt: subscription.createdAt.toISOString(),
            startDate: subscription.startDate.toISOString(),
            endDate: subscription.endDate.toISOString(),
            member: { id: member.id, name: "Jordan Member", email: member.email },
            plan: { id: plan.id, name: plan.name, duration: 30, price: 999 },
        });
    }, 30000);

    test("OWNER can filter by effective ACTIVE status", async () => {
        const { owner, gymId, plan } = await createOwnerGymAndPlan();
        const active = await createUser("active_member");
        const ended = await createUser("ended_member");
        await createSubscription({ userId: active.id, gymId, planId: plan.id });
        await createSubscription({ userId: ended.id, gymId, planId: plan.id, endDate: new Date(Date.now() - 1000) });

        const response = await request(app)
            .get(`/api/gym/${gymId}/subscriptions?status=ACTIVE`)
            .set("Cookie", owner.cookies);

        expect(response.statusCode).toBe(200);
        expect(response.body.data).toHaveLength(1);
        expect(response.body.data[0].userId).toBe(active.id);
        expect(response.body.data[0].status).toBe("ACTIVE");
    });

    test("OWNER can filter by effective EXPIRE status", async () => {
        const { owner, gymId, plan } = await createOwnerGymAndPlan();
        const storedExpired = await createUser("stored_expired");
        const staleActive = await createUser("stale_active");
        const past = new Date(Date.now() - 1000);
        await createSubscription({ userId: storedExpired.id, gymId, planId: plan.id, status: "EXPIRE", endDate: past });
        await createSubscription({ userId: staleActive.id, gymId, planId: plan.id, status: "ACTIVE", endDate: past });

        const response = await request(app)
            .get(`/api/gym/${gymId}/subscriptions?status=EXPIRE`)
            .set("Cookie", owner.cookies);

        expect(response.statusCode).toBe(200);
        expect(response.body.data.map((item) => item.userId).sort()).toEqual([storedExpired.id, staleActive.id].sort());
        expect(response.body.data.every((item) => item.status === "EXPIRE")).toBe(true);
    });

    test("OWNER can filter by CANCELLED status", async () => {
        const { owner, gymId, plan } = await createOwnerGymAndPlan();
        const cancelled = await createUser("cancelled_member");
        const active = await createUser("current_member");
        await createSubscription({ userId: cancelled.id, gymId, planId: plan.id, status: "CANCELLED", endDate: new Date(Date.now() - 1000) });
        await createSubscription({ userId: active.id, gymId, planId: plan.id });

        const response = await request(app)
            .get(`/api/gym/${gymId}/subscriptions?status=CANCELLED`)
            .set("Cookie", owner.cookies);

        expect(response.statusCode).toBe(200);
        expect(response.body.data.map((item) => item.userId)).toEqual([cancelled.id]);
        expect(response.body.data[0].status).toBe("CANCELLED");
    });

    test("rejects an invalid status filter", async () => {
        const { owner, gymId } = await createOwnerGymAndPlan();

        const response = await request(app)
            .get(`/api/gym/${gymId}/subscriptions?status=PAID`)
            .set("Cookie", owner.cookies);

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe("Validation failed");
    });

    test.each(["TRAINER", "MEMBER"])("rejects gym role %s", async (role) => {
        const { gymId } = await createOwnerGymAndPlan();
        const user = await createUser(`role_${role.toLowerCase()}`);
        await addMembership(user.id, gymId, role);

        const response = await request(app)
            .get(`/api/gym/${gymId}/subscriptions`)
            .set("Cookie", user.cookies);

        expect(response.statusCode).toBe(403);
        expect(response.body.message).toBe("Access Denied");
    });

    test("rejects an authenticated non-member", async () => {
        const { gymId } = await createOwnerGymAndPlan();
        const visitor = await createUser("non_member");

        const response = await request(app)
            .get(`/api/gym/${gymId}/subscriptions`)
            .set("Cookie", visitor.cookies);

        expect(response.statusCode).toBe(403);
        expect(response.body.message).toBe("You are not a member of this gym");
    });

    test("does not grant access to a platform ADMIN without gym OWNER membership", async () => {
        const { gymId } = await createOwnerGymAndPlan();
        const admin = await createUser("platform_admin", "ADMIN");

        const response = await request(app)
            .get(`/api/gym/${gymId}/subscriptions`)
            .set("Cookie", admin.cookies);

        expect(response.statusCode).toBe(403);
        expect(response.body.message).toBe("You are not a member of this gym");
    });

    test("requires the existing authentication cookie", async () => {
        const response = await request(app).get(`/api/gym/${randomUUID()}/subscriptions`);

        expect(response.statusCode).toBe(401);
        expect(response.body.message).toBe("Authentication required");
    });

    test("never returns subscriptions from another gym", async () => {
        const { owner, gymId: targetGymId, plan: targetPlan } = await createOwnerGymAndPlan();
        const otherGymId = await createGym(owner, "Other Subscription Gym");
        const otherPlan = await createPlan(owner, otherGymId, "Other gym plan");
        const targetMember = await createUser("target_subscription_member");
        const otherMember = await createUser("other_subscription_member");
        const targetSubscription = await createSubscription({ userId: targetMember.id, gymId: targetGymId, planId: targetPlan.id });
        await createSubscription({ userId: otherMember.id, gymId: otherGymId, planId: otherPlan.id });

        const response = await request(app)
            .get(`/api/gym/${targetGymId}/subscriptions`)
            .set("Cookie", owner.cookies);

        expect(response.statusCode).toBe(200);
        expect(response.body.data.map((item) => item.id)).toEqual([targetSubscription.id]);
    });

    test("returns an empty array when a gym has no subscriptions", async () => {
        const { owner, gymId } = await createOwnerGymAndPlan();

        const response = await request(app)
            .get(`/api/gym/${gymId}/subscriptions`)
            .set("Cookie", owner.cookies);

        expect(response.statusCode).toBe(200);
        expect(response.body).toEqual({ message: "Subscriptions fetched successfully", data: [] });
    });

    test("returns an ended stored ACTIVE subscription as effective EXPIRE", async () => {
        const { owner, gymId, plan } = await createOwnerGymAndPlan();
        const member = await createUser("stale_status_member");
        const pastEndDate = new Date(Date.now() - 1000);
        const subscription = await createSubscription({ userId: member.id, gymId, planId: plan.id, status: "ACTIVE", endDate: pastEndDate });

        const response = await request(app)
            .get(`/api/gym/${gymId}/subscriptions`)
            .set("Cookie", owner.cookies);

        expect(response.statusCode).toBe(200);
        expect(response.body.data).toHaveLength(1);
        expect(response.body.data[0].id).toBe(subscription.id);
        expect(response.body.data[0].status).toBe("EXPIRE");
        const stored = await prisma.subscription.findUnique({ where: { id: subscription.id }, select: { status: true } });
        expect(stored.status).toBe("ACTIVE");
    });

    test("excludes an ended stored ACTIVE subscription from ACTIVE filtering", async () => {
        const { owner, gymId, plan } = await createOwnerGymAndPlan();
        const member = await createUser("expired_active_filter_member");
        await createSubscription({ userId: member.id, gymId, planId: plan.id, endDate: new Date(Date.now() - 1000) });

        const response = await request(app)
            .get(`/api/gym/${gymId}/subscriptions?status=ACTIVE`)
            .set("Cookie", owner.cookies);

        expect(response.statusCode).toBe(200);
        expect(response.body.data).toEqual([]);
    });

    test("does not expose passwords or unrelated user fields", async () => {
        const { owner, gymId, plan } = await createOwnerGymAndPlan();
        const member = await createUser("private_member");
        await prisma.profile.create({ data: { userId: member.id, name: "Private Member", age: 31, gender: "unspecified" } });
        const subscription = await createSubscription({ userId: member.id, gymId, planId: plan.id });

        const response = await request(app)
            .get(`/api/gym/${gymId}/subscriptions`)
            .set("Cookie", owner.cookies);

        expect(response.statusCode).toBe(200);
        const item = response.body.data.find((candidate) => candidate.id === subscription.id);
        expect(Object.keys(item).sort()).toEqual(["createdAt", "endDate", "gymId", "id", "member", "plan", "planId", "startDate", "status", "userId"]);
        expect(Object.keys(item.member).sort()).toEqual(["email", "id", "name"]);
        expect(Object.keys(item.plan).sort()).toEqual(["duration", "id", "name", "price"]);
        expect(JSON.stringify(item)).not.toContain("password");
        expect(item.member).toEqual({ id: member.id, name: "Private Member", email: member.email });
    });

    test("excludes a subscription whose plan belongs to another gym", async () => {
        const { owner, gymId: targetGymId } = await createOwnerGymAndPlan();
        const otherGymId = await createGym(owner, "Mismatched Plan Gym");
        const foreignPlan = await createPlan(owner, otherGymId, "Foreign plan");
        const member = await createUser("mismatched_plan_member");
        await createSubscription({ userId: member.id, gymId: targetGymId, planId: foreignPlan.id });

        const response = await request(app)
            .get(`/api/gym/${targetGymId}/subscriptions`)
            .set("Cookie", owner.cookies);

        expect(response.statusCode).toBe(200);
        expect(response.body.data).toEqual([]);
    });
});
