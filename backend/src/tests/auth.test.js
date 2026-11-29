const request = require("supertest");
const { randomUUID } = require("crypto");
const app = require("../app");

const createTestUser = async () => {
    const email = `test_${randomUUID()}@gmail.com`;
    const password = "password123";

    const response = await request(app)
        .post("/api/auth/register")
        .send({
            email,
            password,
        });

    return { email, password, response };
};

describe("Authentication API", () => {

    test("should register a new user", async () => {
        const email = `test_${randomUUID()}@gmail.com`;

        const response = await request(app)
            .post("/api/auth/register")
            .send({
                email,
                password: "password123",
            });

        expect(response.statusCode).toBe(201);
        expect(response.body).toHaveProperty("message");
        expect(response.body).toHaveProperty("user");
    });


    test("should reject invalid email", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({
                email: "invalid-email",
                password: "password123",
            });

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("message");
    });


    test("should reject invalid password", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({
                email: `test_${randomUUID()}@gmail.com`,
                password: "123",
            });

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("message");
    });


    test("should reject duplicate email", async () => {
        const { email, password } = await createTestUser();

        const response = await request(app)
            .post("/api/auth/register")
            .send({
                email,
                password,
            });

        expect(response.statusCode).toBe(409);
        expect(response.body).toHaveProperty("message");
    });


    test("should login successfully", async () => {
        const { email, password } = await createTestUser();

        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email,
                password,
            });

        expect(response.statusCode).toBe(200);
        expect(response.body).toHaveProperty("message");
        // expect(response.body).toHaveProperty("user");

        expect(response.headers["set-cookie"]).toBeDefined();
        expect(response.headers["set-cookie"][0]).toMatch(/token=/);
    });


    test("should reject login with wrong password", async () => {
        const { email } = await createTestUser();

        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email,
                password: "wrongpassword",
            });

        expect(response.statusCode).toBe(401);
        expect(response.body.message).toBe("Incorrect credentials");
    });


    test("should reject login for non-existent user", async () => {
        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email: `notfound_${randomUUID()}@gmail.com`,
                password: "password123",
            });

        expect(response.statusCode).toBe(401);
        expect(response.body.message).toBe("Incorrect credentials");
    });


    test("should logout successfully", async () => {
        const { email, password } = await createTestUser();

        const loginResponse = await request(app)
            .post("/api/auth/login")
            .send({
                email,
                password,
            });

        expect(loginResponse.statusCode).toBe(200);

        const cookies = loginResponse.headers["set-cookie"];

        const logoutResponse = await request(app)
            .post("/api/auth/logout")
            .set("Cookie", cookies);

        expect(logoutResponse.statusCode).toBe(200);
        expect(logoutResponse.body).toHaveProperty("message");

        expect(logoutResponse.headers["set-cookie"]).toBeDefined();
        expect(logoutResponse.headers["set-cookie"][0]).toMatch(/token=/);
    });

});