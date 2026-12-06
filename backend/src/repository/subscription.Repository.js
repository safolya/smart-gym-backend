const prisma = require("../config/db")
const notificationQueue = require("../queues/notification.queue");


exports.findPlan = (planId) => {
  return prisma.plan.findUnique({ where: { id: planId } })
}

exports.findActive = async (userId, gymId) => {
  return prisma.subscription.findFirst({
    where: {
      userId,
      gymId,
      status: "ACTIVE"
    }
  })
}

// exports.findMembership = (userId, gymId) => {
//   return prisma.membership.findFirst({
//     where: { userId, gymId },
//   });
// };

// exports.createMembership = (userId, gymId) => {
//   return prisma.membership.create({
//     data: {
//       userId,
//       gymId,
//       role: "MEMBER",
//     },
//   });
// };

// Ensure membership exists without a find-then-create race.
// Requires @@unique([userId, gymId]) in the Membership model.
exports.ensureMembership = (userId, gymId) => {
    return prisma.membership.upsert({
        where: {
            userId_gymId: {
                userId,
                gymId,
            },
        },
        update: {},
        create: {
            userId,
            gymId,
            role: "MEMBER",
        },
    });
};

exports.createSubscription = async (data) => {
  return prisma.subscription.create({ data });
}

exports.findSubscriptionsByGymId = (gymId) => {
  return prisma.subscription.findMany({
    where: {
      gymId,
      // Subscription.gymId and planId are independent foreign keys. Enforce
      // their gym pairing in the read query as well as on subscription create.
      Plan: { is: { gymId } },
    },
    select: {
      id: true,
      gymId: true,
      planId: true,
      userId: true,
      status: true,
      createdAt: true,
      startDate: true,
      endDate: true,
      Plan: {
        select: {
          id: true,
          name: true,
          duration: true,
          price: true,
        },
      },
      User: {
        select: {
          id: true,
          email: true,
          Profile: { select: { name: true } },
        },
      },
    },
    orderBy: [
      { createdAt: "desc" },
      { id: "desc" },
    ],
  });
}
