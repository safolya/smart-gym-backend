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