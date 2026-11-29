const prisma = require("../config/db");

exports.expireSubscriptions = async (now = new Date()) => {
    const result = await prisma.subscription.updateMany({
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

    return {
        success: true,
        expiredCount: result.count,
    };
};