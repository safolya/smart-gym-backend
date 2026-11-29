
exports.prepareData=(data)=>{
     return {
    weightTrend: data.progress.map(p => p.weight),
    workoutCount: data.workout.length,
    topExercises: [
            ...new Set(
                data.workout.flatMap((w) =>
                    w.WorkoutLog.map((log) => log.Exercise.name)
                )
            ),
        ].slice(0, 5),
  };
}