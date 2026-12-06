const gymService=require("../services/gym.service")

exports.createGym=async(req,res,next)=>{
  try {
    const data=await gymService.createGym(req.user.id,req.body);
    res.status(201).json({
        message:"Gym Created Successfully",
        data
    })
  } catch (error) {
    next(error);
  }
}



exports.joinGym=async(req,res,next)=>{
  try {

    const data=await gymService.joinGym(req.user.id,req.params.gymId);

    res.status(201).json({
      message:"Memeber added Successfully",
      data
    })
    
  } catch (error) {
    next(error);
  }
}

exports.getGymMembers=async(req,res,next)=>{
  try {
    const data=await gymService.getGymMembers(req.params.gymId);
    res.status(200).json({
      message:"Gym members fetched successfully",
      data
    });
  } catch (error) {
    next(error);
  }
}
