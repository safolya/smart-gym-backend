const planRepository=require('../repository/plan.Repository')
const appError=require("../utils/appError")

exports.createPlan=async(gymId,{name,price,duration})=>{
   try{
      return await planRepository.plan(gymId,name,price,duration)
   }catch (error) {
        // Duplicate plan name within the same gym
        if (error.code === "P2002") {
            throw new appError(
                "Plan with this name already exists",
                409
            );
        }
        throw error;
    }
}

exports.getPlansByGymId=async(gymId)=>{
   return await planRepository.findPlansByGymId(gymId)
}
