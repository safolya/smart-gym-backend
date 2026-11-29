const request = require("supertest");
const { randomUUID } = require("crypto");
const app = require("../app");

const createUser = async () => {
    const email = `plan_${randomUUID()}@gmail.com`;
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
            name: `Plan Test Gym ${randomUUID()}`,
            location: "Kolkata",
        });

    expect(response.statusCode).toBe(201);

    return response.body.data.id;
};


describe("Plan API", () => {

    test("should reject plan creation without authentication", async () => {
        const fakeGymId = randomUUID();

        const response = await request(app)
            .post(`/api/gym/${fakeGymId}/plans`)
            .send({
                name: "Basic Plan",
                price: 999,
                duration: 30,
            });

        expect(response.statusCode).toBe(401);
        expect(response.body).toHaveProperty("message");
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
                name: `Basic Plan ${randomUUID()}`,
                price: 999,
                duration: 30,
            });

        expect(response.statusCode).toBe(201);
        expect(response.body).toHaveProperty(
            "message",
            "Plan Created Succesfully"
        );

        expect(response.body).toHaveProperty("plan");

        expect(response.body.plan).toHaveProperty("id");
        expect(response.body.plan).toHaveProperty("gymId");
        expect(response.body.plan).toHaveProperty("name");
        expect(response.body.plan).toHaveProperty("price");
        expect(response.body.plan).toHaveProperty("duration");
    });


    test("should reject MEMBER from creating a plan", async () => {
        const owner = await createUser();

        const ownerCookies = await loginUser(
            owner.email,
            owner.password
        );

        const gymId = await createGym(ownerCookies);

        const member = await createUser();

        const memberCookies = await loginUser(
            member.email,
            member.password
        );

        const joinResponse = await request(app)
            .post(`/api/gym/${gymId}/join`)
            .set("Cookie", memberCookies);

        expect(joinResponse.statusCode).toBe(201);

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


    test("should reject NON-MEMBER from creating a plan", async () => {
        const owner = await createUser();

        const ownerCookies = await loginUser(
            owner.email,
            owner.password
        );

        const gymId = await createGym(ownerCookies);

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


    test("should reject invalid plan data", async () => {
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
                name: "",
                price: -100,
                duration: 0,
            });

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("message");
    });


    test("should reject duplicate plan name in the same gym", async () => {
        const owner = await createUser();

        const ownerCookies = await loginUser(
            owner.email,
            owner.password
        );

        const gymId = await createGym(ownerCookies);

        const planName = `Duplicate Plan ${randomUUID()}`;

        const firstResponse = await request(app)
            .post(`/api/gym/${gymId}/plans`)
            .set("Cookie", ownerCookies)
            .send({
                name: planName,
                price: 999,
                duration: 30,
            });

        expect(firstResponse.statusCode).toBe(201);

        const secondResponse = await request(app)
            .post(`/api/gym/${gymId}/plans`)
            .set("Cookie", ownerCookies)
            .send({
                name: planName,
                price: 1499,
                duration: 60,
            });

        expect(secondResponse.statusCode).toBe(409);
        expect(secondResponse.body).toHaveProperty("message");
    });

});