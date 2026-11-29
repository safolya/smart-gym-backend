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