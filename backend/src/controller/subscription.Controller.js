const subscriptionServices=require("../services/subscription.service")

exports.subscription=async(req,res,next)=>{
    try {
        const { gymId, planId } = req.params;
        const userId = req.user.id;
        console.log(userId);
        const subscription = await subscriptionServices.subscription(userId, gymId, planId);
        res.status(201).json(subscription);

    } catch (error) {
        next(error);
    }
}