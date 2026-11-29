const errorMiddleware = require("../middleware/error.middleware");

describe("Error Middleware", () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    test("should hide unexpected internal errors from the client", () => {
        const err = new Error("Database connection password leaked");

        const req = {};

        const json = jest.fn();
        const res = {
            status: jest.fn().mockReturnValue({ json }),
        };

        const next = jest.fn();

        const consoleErrorSpy = jest
            .spyOn(console, "error")
            .mockImplementation(() => {});

        errorMiddleware(err, req, res, next);

        expect(res.status).toHaveBeenCalledWith(500);

        expect(json).toHaveBeenCalledWith({
            success: false,
            message: "Internal server error",
        });

        // Sensitive/internal error details must not be sent to the client.
        const responseBody = json.mock.calls[0][0];

        expect(responseBody.message).not.toContain("Database");
        expect(responseBody.message).not.toContain("password");
        expect(responseBody).not.toHaveProperty("stack");

        // The full error is still logged on the server.
        expect(consoleErrorSpy).toHaveBeenCalledWith(err);
    });

    test("should preserve operational errors for the client", () => {
        const err = {
            statusCode: 403,
            message: "You are not a member of this gym",
            isOperational: true,
        };

        const req = {};

        const json = jest.fn();
        const res = {
            status: jest.fn().mockReturnValue({ json }),
        };

        const next = jest.fn();

        const consoleWarnSpy = jest
            .spyOn(console, "warn")
            .mockImplementation(() => {});

        errorMiddleware(err, req, res, next);

        expect(res.status).toHaveBeenCalledWith(403);

        expect(json).toHaveBeenCalledWith({
            success: false,
            message: "You are not a member of this gym",
        });

        expect(consoleWarnSpy).toHaveBeenCalledWith(
            "You are not a member of this gym"
        );
    });
});