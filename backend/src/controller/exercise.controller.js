const exerciseService=require("../services/exercise.service")


exports.exercise=async(req,res,next)=>{
   try {
    const {gymId}=req.params;
    const data=await exerciseService.exercise(gymId,req.body.name);
    res.status(201).json({
        message:"Exercise Created Successfully",
        data
    })
    
   } catch (error) {
     next(error);
   }
}