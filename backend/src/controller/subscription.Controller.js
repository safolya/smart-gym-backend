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

exports.listGymSubscriptions=async(req,res,next)=>{
    try {
        const data=await subscriptionServices.listGymSubscriptions(
            req.params.gymId,
            req.query.status,
        );
        res.status(200).json({
            message:"Subscriptions fetched successfully",
            data,
        });
    } catch (error) {
        next(error);
    }
}
