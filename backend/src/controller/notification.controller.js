const notificationService = require('../services/notification.service');

exports.getNotifications = async (req, res, next) => {
    try{
        const userId = req.user.id;
        const notifications = await notificationService.getUserNotifications(userId);
        res.json(notifications);
    } catch (error) {
        next(error);
    }
}

exports.markAsRead = async (req, res, next) => {
    try {
        const notificationId = req.params.notificationId; 
        const userId=req.user.id;
        await notificationService.readNotification(notificationId,userId);
        res.json({ message: 'Notification marked as read' });
    }   
    catch (error) {
        next(error);
    }
}   