const prisma = require("../config/db")


exports.findExercisesByIdsForGym = (gymId, exerciseIds) => {
        return prisma.exercise.findMany({
            where: {
                gymId,
                id: {
                    in: exerciseIds,
                },
            },
            select: {
                id: true,
            },
        });
    };

exports.createWorkout = (gymId, userId, logs) => {
    return prisma.workout.create({
        data: {
            userId,
            gymId,
            WorkoutLog: {
                create: logs.map((log) => ({
                    exerciseId: log.exerciseId,
                    sets: Number(log.sets),
                    reps: Number(log.reps),
                    weight: Number(log.weight),
                })),
            },
        },
        include: {
            WorkoutLog: {
                include: {
                    Exercise: true,
                },
            },
        }
    })
}

exports.getWorkouts = (userId, gymId) => {
    return prisma.workout.findMany({
        where: {
            userId,
            gymId
        },

        include: {
            WorkoutLog: {
                include: {
                    Exercise: true,
                },
            },
        },
        orderBy: {
            createdAt: "desc"
        }
    })
}