const progressRepository = require("../repository/progress.repository")
// Temporary development mode: progress endpoints intentionally avoid the
// standalone Redis client while keeping Redis available to queues/workers.
// const redis = require("../config/redis");
const uploadToCloudinary = require("../utils/uploadToCloudinary");

exports.addProgress = async (userId, gymId, data, file) => {
    console.log(gymId)

    let uploadPhoto = null;

    if (file) {
        uploadPhoto = await uploadToCloudinary(file.buffer, "smart-gym/progress");
    }
    const progress = await progressRepository.progress(
        userId, gymId,
        {
            ...data,
            weight: Number(data.weight),
            bodyFat: Number(data.bodyFat),
            photo: uploadPhoto ?
                {
                    url:
                        uploadPhoto.secure_url,

                    publicId:
                        uploadPhoto.public_id
                }
                :
                null

        }
    )
    // The former cache invalidation is intentionally disabled so a committed
    // progress record cannot turn into an HTTP error if Redis is unavailable.
    // await redis.del(`progress:${userId}:${gymId}`);
    return progress;
}

exports.getProgress = async (userId, gymId) => {
    // Temporary development mode: read the authoritative history directly
    // from PostgreSQL. Keep the previous Redis implementation commented here
    // for an easy, explicit re-enable after a quota-safe cache is available.
    // const cacheKey = `progress:${userId}:${gymId}`;
    // const cachedData = await redis.get(cacheKey);
    // if (cachedData) return JSON.parse(cachedData);
    // const data = await progressRepository.getProgress(userId, gymId);
    // await redis.set(cacheKey, JSON.stringify(data), "EX", 3600);
    // return data;
    return progressRepository.getProgress(userId, gymId);
}

exports.getWeightTrend = async (userId, gymId) => {
    return await progressRepository.weightTrend(userId, gymId);
}
