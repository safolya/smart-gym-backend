const planService=require("../services/plan.service")

exports.getPlans=async(req,res,next)=>{
  try {
    const plans=await planService.getPlansByGymId(req.params.gymId);
    res.status(200).json({
        message:"Plans fetched successfully",
        data:plans
    })
  } catch (error) {
    next(error);
  }
}

exports.createPlan=async(req,res,next)=>{
  try {
    const plan=await planService.createPlan(req.params.gymId,req.body);
    res.status(201).json({
        message:"Plan Created Succesfully",
        plan
    })
  } catch (error) {
    next(error);
  }
}
