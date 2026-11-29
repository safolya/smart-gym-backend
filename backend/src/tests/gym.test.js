const request = require("supertest");
const { randomUUID } = require("crypto");
const app = require("../app");

const createUser = async () => {
    const email = `gym_test_${randomUUID()}@gmail.com`;
    const password = "password123";

    const registerResponse = await request(app)
        .post("/api/auth/register")
        .send({
            email,
            password,
        });

    expect(registerResponse.statusCode).toBe(201);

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

describe("Gym API", () => {

    test("should reject gym creation without authentication", async () => {
        const response = await request(app)
            .post("/api/gym/")
            .send({
                name: "Test Gym",
                location: "Kolkata",
            });

        expect(response.statusCode).toBe(401);
        expect(response.body).toHaveProperty("message");
    });


    test("should create a gym for authenticated user", async () => {
        const { email, password } = await createUser();
        const cookies = await loginUser(email, password);

        const response = await request(app)
            .post("/api/gym/")
            .set("Cookie", cookies)
            .send({
                name: `Test Gym ${randomUUID()}`,
                location: "Kolkata",
            });

        expect(response.statusCode).toBe(201);
        expect(response.body).toHaveProperty(
            "message",
            "Gym Created Successfully"
        );
        expect(response.body).toHaveProperty("data");
    });


    test("should reject invalid gym data", async () => {
        const { email, password } = await createUser();
        const cookies = await loginUser(email, password);

        const response = await request(app)
            .post("/api/gym/")
            .set("Cookie", cookies)
            .send({
                name: "",
                location: "",
            });

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("message");
    });


    test("should allow another authenticated user to join a gym", async () => {
        // Create gym owner
        const owner = await createUser();
        const ownerCookies = await loginUser(
            owner.email,
            owner.password
        );

        const createGymResponse = await request(app)
            .post("/api/gym/")
            .set("Cookie", ownerCookies)
            .send({
                name: `Join Test Gym ${randomUUID()}`,
                location: "Kolkata",
            });

        expect(createGymResponse.statusCode).toBe(201);

        const gymId = createGymResponse.body.data.id;

        // Create second user
        const member = await createUser();
        const memberCookies = await loginUser(
            member.email,
            member.password
        );

        const joinResponse = await request(app)
            .post(`/api/gym/${gymId}/join`)
            .set("Cookie", memberCookies);

        expect(joinResponse.statusCode).toBe(201);
        expect(joinResponse.body).toHaveProperty(
            "message",
            "Memeber added Successfully"
        );
        expect(joinResponse.body).toHaveProperty("data");
    });


    test("should reject joining a gym without authentication", async () => {
        const owner = await createUser();
        const ownerCookies = await loginUser(
            owner.email,
            owner.password
        );

        const createGymResponse = await request(app)
            .post("/api/gym/")
            .set("Cookie", ownerCookies)
            .send({
                name: `Auth Test Gym ${randomUUID()}`,
                location: "Kolkata",
            });

        expect(createGymResponse.statusCode).toBe(201);

        const gymId = createGymResponse.body.data.id;

        const response = await request(app)
            .post(`/api/gym/${gymId}/join`);

        expect(response.statusCode).toBe(401);
        expect(response.body).toHaveProperty("message");
    });

});