const prisma=require("../config/db")

exports.create=(userId,name,location)=>{
    return prisma.gym.create({
        data:{
            name,
            location,
            ownerId:userId,
            Membership:{
                create:{
                    userId:userId,
                    role:"OWNER"
                }
            }
        },
        include:{
            Membership:true
        }
    })
}


exports.addMember=(userId,gymId)=>{
    return prisma.membership.create(
        {
            data:{
                userId:userId,
                gymId:gymId,
                role:"MEMBER"
            }
        }
    )
}