const subscriptionRepository = require("../repository/subscription.Repository")
const notificationQueue = require("../queues/notification.queue")
const appError = require("../utils/appError");

exports.subscription = async (userId, gymId, planId) => {
    const existing = await subscriptionRepository.findActive(userId, gymId);

    if (existing) {
        throw new appError("Already have active subscription", 409);
    }

    const plan = await subscriptionRepository.findPlan(planId)

    if (!plan) {
        throw new appError("No Plan found", 404);
    }

    if (plan.gymId !== gymId) {
        throw new appError("Invalid Plan for this gym", 400);
    }

    // let membership = await subscriptionRepository.findMembership(
    //     userId,
    //     gymId
    // );

    // if (!membership) {
    //     membership = await subscriptionRepository.createMembership(
    //         userId,
    //         gymId
    //     );
    // }

    //  Ensure membership exists
    await subscriptionRepository.ensureMembership(
        userId,
        gymId
    );



    const startDate = new Date();
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + plan.duration);

    let subscription;
    try {
        subscription = await subscriptionRepository.createSubscription({
            userId,
            gymId,
            planId,
            startDate,
            endDate,
            status: "ACTIVE"
        });
    } catch (error) {

        if (error.code === "P2002") {
            throw new appError(
                "Already have active subscription",
                409
            );
        }

        throw error;
    }

    const reminderTime =
        3 * 24 * 60 * 60 * 1000;

    const delayMs =
        subscription.endDate.getTime() -
        Date.now() -
        reminderTime;
    try {

        await notificationQueue.add(
            "subscription-expiry-reminder",
            {
                userId,
                gymId,
                title: "Membership Expiring Soon",
                message:
                    "Your gym membership will expire soon. Please renew it.",
            },
            {
                delay: Math.max(delayMs, 0),

                // One reminder job per subscription
                jobId: `subscription-expiry-reminder-${subscription.id}`,
            }
        );
    } catch (queueError) {
        console.error(
            "Subscription created, but reminder scheduling failed:",
            queueError
        );
    }
    return subscription;

}