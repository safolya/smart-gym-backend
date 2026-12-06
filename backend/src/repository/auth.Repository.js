const prisma = require("../config/db")

exports.createUser=(data)=>{
    return prisma.user.create({
        data,
        select: {
            id: true,
            email: true,
            role: true
        }
    })
};


exports.findByEmail=(email)=>{
    return prisma.user.findUnique({
        where:{
            email:email
        }
    })
}

exports.findCurrentUserById=(userId)=>{
    return prisma.user.findUnique({
        where:{
            id:userId
        },
        select:{
            id:true,
            email:true,
            role:true,
            Membership:{
                select:{
                    role:true,
                    Gym:{
                        select:{
                            id:true,
                            name:true
                        }
                    }
                }
            }
        }
    })
}
