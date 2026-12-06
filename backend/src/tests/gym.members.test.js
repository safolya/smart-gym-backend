const request = require("supertest");
const { randomUUID } = require("crypto");
const app = require("../app");
const prisma = require("../config/db");
const gymRepository = require("../repository/gym.repository");

const createdUserIds = new Set();
const createdGymIds = new Set();

const registerAndLogin = async (label = "gym_members", platformRole = null) => {
    const email = `${label}_${randomUUID()}@example.com`;
    const password = "password123";
    const registerResponse = await request(app)
        .post("/api/auth/register")
        .send({ email, password });

    if (registerResponse.body.user?.id) createdUserIds.add(registerResponse.body.user.id);
    expect(registerResponse.statusCode).toBe(201);

    if (platformRole) {
        await prisma.user.update({ where: { id: registerResponse.body.user.id }, data: { role: platformRole } });
    }

    const loginResponse = await request(app)
        .post("/api/auth/login")
        .send({ email, password });
    expect(loginResponse.statusCode).toBe(200);

    return {
        id: registerResponse.body.user.id,
        email,
        cookies: loginResponse.headers["set-cookie"],
    };
};

const createGym = async (cookies, label = "Members Test Gym") => {
    const response = await request(app)
        .post("/api/gym/")
        .set("Cookie", cookies)
        .send({ name: `${label} ${randomUUID()}`, location: "Test location" });

    if (response.body.data?.id) createdGymIds.add(response.body.data.id);
    expect(response.statusCode).toBe(201);
    return response.body.data.id;
};

const addMembership = (userId, gymId, role) => prisma.membership.create({
    data: { userId, gymId, role },
});

afterEach(async () => {
    const userIds = [...createdUserIds];
    const gymIds = [...createdGymIds];
    const membershipFilters = [];
    if (userIds.length) membershipFilters.push({ userId: { in: userIds } });
    if (gymIds.length) membershipFilters.push({ gymId: { in: gymIds } });

    try {
        if (userIds.length) {
            await prisma.profile.deleteMany({ where: { userId: { in: userIds } } });
            expect(await prisma.profile.count({ where: { userId: { in: userIds } } })).toBe(0);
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
    }
});

describe("GET /api/gym/:gymId/members", () => {
    test("OWNER can list gym members with their membership roles", async () => {
        const owner = await registerAndLogin();
        const gymId = await createGym(owner.cookies);
        const member = await registerAndLogin();
        await prisma.profile.create({ data: { userId: member.id, name: "Jordan Member" } });
        await addMembership(member.id, gymId, "MEMBER");

        const response = await request(app)
            .get(`/api/gym/${gymId}/members`)
            .set("Cookie", owner.cookies);

        expect(response.statusCode).toBe(200);
        expect(response.body.message).toBe("Gym members fetched successfully");
        expect(response.body.data).toEqual(expect.arrayContaining([
            { id: owner.id, email: owner.email, name: null, role: "OWNER" },
            { id: member.id, email: member.email, name: "Jordan Member", role: "MEMBER" },
        ]));
    });

    test("TRAINER can list gym members", async () => {
        const owner = await registerAndLogin();
        const gymId = await createGym(owner.cookies);
        const trainer = await registerAndLogin();
        await addMembership(trainer.id, gymId, "TRAINER");

        const response = await request(app)
            .get(`/api/gym/${gymId}/members`)
            .set("Cookie", trainer.cookies);

        expect(response.statusCode).toBe(200);
        expect(response.body.data.map((member) => member.role)).toEqual(expect.arrayContaining(["OWNER", "TRAINER"]));
    });

    test("rejects a gym MEMBER", async () => {
        const owner = await registerAndLogin();
        const gymId = await createGym(owner.cookies);
        const member = await registerAndLogin();
        await addMembership(member.id, gymId, "MEMBER");

        const response = await request(app)
            .get(`/api/gym/${gymId}/members`)
            .set("Cookie", member.cookies);

        expect(response.statusCode).toBe(403);
        expect(response.body.message).toBe("Access Denied");
    });

    test("rejects a platform ADMIN without gym membership", async () => {
        const owner = await registerAndLogin();
        const gymId = await createGym(owner.cookies);
        const admin = await registerAndLogin("platform_admin", "ADMIN");

        const response = await request(app)
            .get(`/api/gym/${gymId}/members`)
            .set("Cookie", admin.cookies);

        expect(response.statusCode).toBe(403);
        expect(response.body.message).toBe("You are not a member of this gym");
    });

    test("rejects an invalid gym ID", async () => {
        const owner = await registerAndLogin();

        const response = await request(app)
            .get("/api/gym/not-a-uuid/members")
            .set("Cookie", owner.cookies);

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe("Invalid gym ID");
    });

    test("never returns members from another gym", async () => {
        const owner = await registerAndLogin();
        const targetGymId = await createGym(owner.cookies, "Target Gym");
        const otherGymId = await createGym(owner.cookies, "Other Gym");
        const targetMember = await registerAndLogin("target_member");
        const otherMember = await registerAndLogin("other_member");
        await addMembership(targetMember.id, targetGymId, "MEMBER");
        await addMembership(otherMember.id, otherGymId, "MEMBER");

        const response = await request(app)
            .get(`/api/gym/${targetGymId}/members`)
            .set("Cookie", owner.cookies);

        expect(response.statusCode).toBe(200);
        expect(response.body.data.map((member) => member.id)).toEqual([owner.id, targetMember.id].sort());
        expect(response.body.data.map((member) => member.id)).not.toContain(otherMember.id);
    });

    test("returns no rows from the membership query when a gym has no membership records", async () => {
        const owner = await registerAndLogin();
        const gym = await prisma.gym.create({
            data: {
                name: `Empty Gym ${randomUUID()}`,
                location: "Test location",
                ownerId: owner.id,
            },
        });
        createdGymIds.add(gym.id);

        await expect(gymRepository.findMembersByGymId(gym.id)).resolves.toEqual([]);
    });

    test("requires the existing authentication cookie", async () => {
        const response = await request(app).get(`/api/gym/${randomUUID()}/members`);

        expect(response.statusCode).toBe(401);
        expect(response.body.message).toBe("Authentication required");
    });

    test("does not expose password hashes or platform authentication fields", async () => {
        const owner = await registerAndLogin();
        const gymId = await createGym(owner.cookies);

        const response = await request(app)
            .get(`/api/gym/${gymId}/members`)
            .set("Cookie", owner.cookies);

        expect(response.statusCode).toBe(200);
        expect(response.body.data[0]).toEqual({
            id: owner.id,
            email: owner.email,
            name: null,
            role: "OWNER",
        });
        expect(response.body.data[0]).not.toHaveProperty("password");
        expect(response.body.data[0]).not.toHaveProperty("platformRole");
    });
});
