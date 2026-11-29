
const workoutRepository = require("../repository/workout.repository")
const appError = require("../utils/appError")

exports.createWorkout = async (gymId, userId, logs) => {
    const exerciseIds = [...new Set(
        logs.map((log) => log.exerciseId)
    )];

    const exercises =
        await workoutRepository.findExercisesByIdsForGym(
            gymId,
            exerciseIds
        );

    if (exercises.length !== exerciseIds.length) {
        throw new appError(
            "One or more exercises do not belong to this gym",
            400
        );
    }
    return await workoutRepository.createWorkout(gymId, userId, logs);
}

exports.getWorkouts = async (userId, gymId) => {
    return await workoutRepository.getWorkouts(userId, gymId);
}