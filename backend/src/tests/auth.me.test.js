const request = require("supertest");
const { randomUUID } = require("crypto");
const jwt = require("jsonwebtoken");
const app = require("../app");
const prisma = require("../config/db");
const createdUserIds = new Set();
const createdGymIds = new Set();

const registerUser = async () => {
    const email = `current_user_${randomUUID()}@gmail.com`;
    const password = "password123";
    const response = await request(app)
        .post("/api/auth/register")
        .send({ email, password });

    if (response.body.user?.id) createdUserIds.add(response.body.user.id);
    expect(response.statusCode).toBe(201);
    return { id: response.body.user.id, email, password };
};

const loginUser = async ({ email, password }) => {
    const response = await request(app)
        .post("/api/auth/login")
        .send({ email, password });

    expect(response.statusCode).toBe(200);
    return response.headers["set-cookie"];
};

const createGym = async (cookies, label = "Current User Gym") => {
    const name = `${label} ${randomUUID()}`;
    const response = await request(app)
        .post("/api/gym/")
        .set("Cookie", cookies)
        .send({ name, location: "Kolkata" });

    if (response.body.data?.id) createdGymIds.add(response.body.data.id);
    expect(response.statusCode).toBe(201);
    return { id: response.body.data.id, name };
};

afterEach(async () => {
    const userIds = [...createdUserIds];
    const gymIds = [...createdGymIds];
    const membershipFilters = [];

    if (userIds.length) membershipFilters.push({ userId: { in: userIds } });
    if (gymIds.length) membershipFilters.push({ gymId: { in: gymIds } });

    try {
        if (membershipFilters.length) {
            await prisma.membership.deleteMany({ where: { OR: membershipFilters } });
            const remainingMemberships = await prisma.membership.count({
                where: { OR: membershipFilters },
            });
            expect(remainingMemberships).toBe(0);
        }

        if (gymIds.length) {
            await prisma.gym.deleteMany({ where: { id: { in: gymIds } } });
            const remainingGyms = await prisma.gym.count({ where: { id: { in: gymIds } } });
            expect(remainingGyms).toBe(0);
        }

        if (userIds.length) {
            await prisma.user.deleteMany({ where: { id: { in: userIds } } });
            const remainingUsers = await prisma.user.count({ where: { id: { in: userIds } } });
            expect(remainingUsers).toBe(0);
        }
    } finally {
        createdUserIds.clear();
        createdGymIds.clear();
    }
});

describe("GET /api/auth/me", () => {
    test("returns the authenticated user with no gym memberships", async () => {
        const account = await registerUser();
        const cookies = await loginUser(account);

        const response = await request(app)
            .get("/api/auth/me")
            .set("Cookie", cookies);

        expect(response.statusCode).toBe(200);
        expect(response.body).toEqual({
            user: { id: account.id, email: account.email, role: "USER" },
            memberships: [],
        });
        expect(response.body.user).not.toHaveProperty("password");
    });

    test("returns the authenticated gym owner's membership", async () => {
        const account = await registerUser();
        const cookies = await loginUser(account);
        const gym = await createGym(cookies, "Owner Gym");

        const response = await request(app)
            .get("/api/auth/me")
            .set("Cookie", cookies);

        expect(response.statusCode).toBe(200);
        expect(response.body.user.role).toBe("USER");
        expect(response.body.memberships).toEqual([
            { gymId: gym.id, gymName: gym.name, role: "OWNER" },
        ]);
    });

    test("returns the authenticated gym member's membership", async () => {
        const owner = await registerUser();
        const ownerCookies = await loginUser(owner);
        const gym = await createGym(ownerCookies, "Member Gym");
        const member = await registerUser();
        const memberCookies = await loginUser(member);

        const joinResponse = await request(app)
            .post(`/api/gym/${gym.id}/join`)
            .set("Cookie", memberCookies);
        expect(joinResponse.statusCode).toBe(201);

        const response = await request(app)
            .get("/api/auth/me")
            .set("Cookie", memberCookies);

        expect(response.statusCode).toBe(200);
        expect(response.body.memberships).toEqual([
            { gymId: gym.id, gymName: gym.name, role: "MEMBER" },
        ]);
    });

    test("returns memberships across gyms with their separate roles", async () => {
        const account = await registerUser();
        const cookies = await loginUser(account);
        const ownedGym = await createGym(cookies, "Owned Gym");

        const otherOwner = await registerUser();
        const otherOwnerCookies = await loginUser(otherOwner);
        const joinedGym = await createGym(otherOwnerCookies, "Joined Gym");

        const joinResponse = await request(app)
            .post(`/api/gym/${joinedGym.id}/join`)
            .set("Cookie", cookies);
        expect(joinResponse.statusCode).toBe(201);

        const response = await request(app)
            .get("/api/auth/me")
            .set("Cookie", cookies);

        expect(response.statusCode).toBe(200);
        expect(response.body.memberships).toHaveLength(2);
        expect(response.body.memberships).toEqual(expect.arrayContaining([
            { gymId: ownedGym.id, gymName: ownedGym.name, role: "OWNER" },
            { gymId: joinedGym.id, gymName: joinedGym.name, role: "MEMBER" },
        ]));
    });

    test("rejects a missing authentication cookie", async () => {
        const response = await request(app).get("/api/auth/me");

        expect(response.statusCode).toBe(401);
        expect(response.body.message).toBe("Authentication required");
    });

    test("rejects an invalid JWT", async () => {
        const response = await request(app)
            .get("/api/auth/me")
            .set("Cookie", "token=not-a-valid-jwt");

        expect(response.statusCode).toBe(401);
        expect(response.body.message).toBe("Invalid token");
    });

    test("rejects an expired JWT", async () => {
        const expiredToken = jwt.sign(
            { id: randomUUID(), role: "USER" },
            process.env.JWT_SECRET,
            { expiresIn: -1, algorithm: "HS256" },
        );

        const response = await request(app)
            .get("/api/auth/me")
            .set("Cookie", `token=${expiredToken}`);

        expect(response.statusCode).toBe(401);
        expect(response.body.message).toBe("Token expired");
    });

    test("rejects a valid token when its user has been deleted", async () => {
        const account = await registerUser();
        const cookies = await loginUser(account);
        await prisma.user.delete({ where: { id: account.id } });

        const response = await request(app)
            .get("/api/auth/me")
            .set("Cookie", cookies);

        expect(response.statusCode).toBe(401);
        expect(response.body.message).toBe("Authentication required");
    });
});
