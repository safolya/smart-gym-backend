const prisma=require("../config/db")

exports.getUserData=async(gymId,userId)=>{
    const progress=await prisma.progressLog.findMany({
        where:{
            userId,
            gymId
        },
        orderBy:{createdAt:"asc"}
    })

    const workout=await prisma.workout.findMany({
        where:{
            userId,
            gymId
        },
        include:{
            WorkoutLog:{
                include:{Exercise:true}
            }
        }
    })

    const normalizedWorkout = workout.map((w) => ({
        ...w,

        logs: w.WorkoutLog.map((log) => ({
            ...log,
            exercise: log.Exercise
        }))
    }));

    return {progress,workout}
}