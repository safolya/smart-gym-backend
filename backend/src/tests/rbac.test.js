const request = require("supertest");
const { randomUUID } = require("crypto");
const app = require("../app");

const createUser = async () => {
    const email = `rbac_${randomUUID()}@gmail.com`;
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
            name: `RBAC Gym ${randomUUID()}`,
            location: "Kolkata",
        });

    expect(response.statusCode).toBe(201);

    return response.body.data.id;
};

describe("Gym Membership & RBAC API", () => {

    test("should reject non-member from accessing a protected gym resource", async () => {
        // Owner creates gym
        const owner = await createUser();
        const ownerCookies = await loginUser(
            owner.email,
            owner.password
        );

        const gymId = await createGym(ownerCookies);

        // Different user who is NOT a member
        const outsider = await createUser();
        const outsiderCookies = await loginUser(
            outsider.email,
            outsider.password
        );

        const response = await request(app)
            .post(`/api/gym/${gymId}/plans`)
            .set("Cookie", outsiderCookies)
            .send({
                name: `Outsider Plan ${randomUUID()}`,
                price: 999,
                duration: 30,
            });

        expect(response.statusCode).toBe(403);
        expect(response.body).toHaveProperty("message");
        expect(response.body.message).toBe(
            "You are not a member of this gym"
        );
    });


    test("should reject MEMBER from owner-only plan creation", async () => {
        // Owner creates gym
        const owner = await createUser();
        const ownerCookies = await loginUser(
            owner.email,
            owner.password
        );

        const gymId = await createGym(ownerCookies);

        // Create member
        const member = await createUser();
        const memberCookies = await loginUser(
            member.email,
            member.password
        );

        // Join gym
        const joinResponse = await request(app)
            .post(`/api/gym/${gymId}/join`)
            .set("Cookie", memberCookies);

        expect(joinResponse.statusCode).toBe(201);

        // MEMBER tries OWNER-only operation
        const response = await request(app)
            .post(`/api/gym/${gymId}/plans`)
            .set("Cookie", memberCookies)
            .send({
                name: `Member Plan ${randomUUID()}`,
                price: 999,
                duration: 30,
            });

        expect(response.statusCode).toBe(403);
        expect(response.body).toHaveProperty("message");
        expect(response.body.message).toBe("Access Denied");
    });


    test("should allow OWNER to create a plan", async () => {
        const owner = await createUser();
        const ownerCookies = await loginUser(
            owner.email,
            owner.password
        );

        const gymId = await createGym(ownerCookies);

        const response = await request(app)
            .post(`/api/gym/${gymId}/plans`)
            .set("Cookie", ownerCookies)
            .send({
                name: `Owner Plan ${randomUUID()}`,
                price: 999,
                duration: 30,
            });

        expect(response.statusCode).toBe(201);
        expect(response.body).toHaveProperty("message");
        expect(response.body).toHaveProperty("plan");

        expect(response.body.plan).toHaveProperty("id");
        expect(response.body.plan).toHaveProperty("name");
        expect(response.body.plan).toHaveProperty("price");
        expect(response.body.plan).toHaveProperty("duration");
    });


    test("should reject protected gym access without authentication", async () => {
        const owner = await createUser();
        const ownerCookies = await loginUser(
            owner.email,
            owner.password
        );

        const gymId = await createGym(ownerCookies);

        const response = await request(app)
            .post(`/api/gym/${gymId}/plans`)
            .send({
                name: `Unauth Plan ${randomUUID()}`,
                price: 999,
                duration: 30,
            });

        expect(response.statusCode).toBe(401);
        expect(response.body).toHaveProperty("message");
    });

});