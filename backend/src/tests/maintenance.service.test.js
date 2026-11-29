jest.mock("../config/db", () => ({
    subscription: {
        updateMany: jest.fn(),
    },
}));

const prisma = require("../config/db");
const maintenanceService = require("../services/maintenance.service");

describe("Maintenance Service", () => {

    beforeEach(() => {
        jest.clearAllMocks();
    });

    test("should expire subscriptions whose end date has passed", async () => {
        const now = new Date("2026-11-23T10:00:00Z");

        prisma.subscription.updateMany.mockResolvedValue({
            count: 2,
        });

        const result =
            await maintenanceService.expireSubscriptions(now);

        expect(prisma.subscription.updateMany).toHaveBeenCalledWith({
            where: {
                status: "ACTIVE",
                endDate: {
                    lt: now,
                },
            },
            data: {
                status: "EXPIRE",
            },
        });

        expect(result).toEqual({
            success: true,
            expiredCount: 2,
        });
    });

    test("should handle when no subscriptions need expiry", async () => {
        prisma.subscription.updateMany.mockResolvedValue({
            count: 0,
        });

        const result =
            await maintenanceService.expireSubscriptions();

        expect(result).toEqual({
            success: true,
            expiredCount: 0,
        });
    });
});