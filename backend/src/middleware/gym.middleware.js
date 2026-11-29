const prisma=require("../config/db")
const appError=require("../utils/appError")

module.exports=async(req,res,next)=>{
  const {gymId}=req.params;

  const membership=await prisma.membership.findFirst({
    where:{
        userId:req.user.id,
        gymId:gymId
    }
  })
  if(!membership){
    throw new appError("You are not a member of this gym", 403);
  }
  req.membership=membership;

  next();
}