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

exports.findMembersByGymId=(gymId)=>{
    return prisma.membership.findMany({
        where:{ gymId },
        select:{
            userId:true,
            role:true,
            User:{
                select:{
                    id:true,
                    email:true,
                    Profile:{ select:{ name:true } },
                },
            },
        },
        orderBy:[
            { userId:"asc" },
            { id:"asc" },
        ],
    })
}
