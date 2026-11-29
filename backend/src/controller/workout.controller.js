const workoutService=require("../services/workout.service")


exports.createWorkout=async(req,res,next)=>{
    try {
        const {gymId}=req.params;
        const userId=req.user.id;
        const {logs}=req.body;
        const data=await workoutService.createWorkout(gymId,userId,logs);
        res.status(201).json({
            message:"Successfull creating workout",
            data
        })
    } catch (error) {
        next(error);
    }
}


exports.getWorkouts=async(req,res,next)=>{
    try {
        const userId=req.user.id;
        const {gymId}=req.params
        const data=await workoutService.getWorkouts(userId,gymId);
        res.status(200).json({
            message:"Workouts Fetch done",
            data
        })
    } catch (error) {
        next(error);
    }
}