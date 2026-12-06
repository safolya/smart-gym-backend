const gymRepository=require("../repository/gym.repository")


exports.createGym=async(userId,{name,location})=>{
    return await gymRepository.create(userId,name,location)
}


exports.joinGym=async(userId,gymId)=>{
    return await gymRepository.addMember(userId,gymId);
}

exports.getGymMembers=async(gymId)=>{
    const memberships=await gymRepository.findMembersByGymId(gymId);
    return memberships.map(({ User, role })=>({
        id:User.id,
        email:User.email,
        name:User.Profile?.name ?? null,
        role,
    }))
}
