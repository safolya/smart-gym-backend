const progressService=require("../services/progress.service")

exports.addProgress=async(req,res,next)=>{
    try {
        const userId=req.user.id;
        const {gymId}=req.params;
        console.log(gymId);
        const data=await progressService.addProgress(userId,gymId,req.body,req.file);
        res.status(200).json({
            message:"Succesfull",
            data
        })
    } catch (error) {
        next(error);
    }
}

exports.getProgress=async(req,res,next)=>{
    try {
        const userId=req.user.id;
        const {gymId}=req.params;
        const data=await progressService.getProgress(userId,gymId);
        res.status(200).json({  
            message:"Succesfull",
            data
        })
    }   
        catch (error) {
        next(error);
    }
}

exports.getWeightTrend=async(req,res,next)=>{
    try {
        const userId=req.user.id;
        const {gymId}=req.params;
        const data=await progressService.getWeightTrend(userId,gymId);
         res.status(200).json({  
            message:"Succesfull",
            data
        })
    } catch (error) {
        next(error);
    }
    

}