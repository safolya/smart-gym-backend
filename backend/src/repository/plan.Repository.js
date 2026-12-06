const prisma=require("../config/db")

exports.plan=(gymId,name,price,duration)=>{
    return prisma.plan.create({
        data:{
            gymId,
            name,
            price,
            duration
        }
    })
}

exports.findPlansByGymId=(gymId)=>{
    return prisma.plan.findMany({
        where:{ gymId },
        select:{
            id:true,
            gymId:true,
            name:true,
            price:true,
            duration:true,
            createdAt:true,
        },
        orderBy:[
            { createdAt:"desc" },
            { id:"desc" },
        ],
    })
}
