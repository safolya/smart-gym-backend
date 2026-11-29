const request = require("supertest");
const app = require("../app");


describe("Security", () => {
    test("should reject oversized JSON payloads", async () => {
        const largePayload = {
            email: "test@gmail.com",
            password: "password123",
            data: "x".repeat(101 * 1024),
        };

        const response = await request(app)
            .post("/api/auth/register")
            .send(largePayload);

        expect(response.statusCode).toBe(413);
        expect(response.body).toHaveProperty("success", false);
    });

});