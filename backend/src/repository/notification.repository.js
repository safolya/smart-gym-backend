const prisma=require("../config/db")

exports.createNotification = (data) => {
    const { idempotencyKey, ...notificationData } = data;

    // Preserve normal creation for notifications
    // that don't originate from an idempotent job.
    if (!idempotencyKey) {
        return prisma.notification.create({
            data: notificationData,
        });
    }

    // Return the existing notification if this job
    // has already created one.
    return prisma.notification.upsert({
        where: {
            idempotencyKey,
        },
        update: {},
        create: {
            ...notificationData,
            idempotencyKey,
        },
    });
};

exports.getNotificationsForUser=async(userId)=>{
    return prisma.notification.findMany({
        where:{userId},
        orderBy:{createdAt:"desc"}
    })
}

exports.markNotificationRead=async(notificationId,userId)=>{
    return prisma.notification.updateMany({
        where:{
            id:notificationId,
            userId
        },
        data:{
            isRead:true
        }
    })
}