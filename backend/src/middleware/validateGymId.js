const { z } = require("zod");
const appError = require("../utils/appError");

const gymIdSchema = z.object({
    gymId: z.string().uuid("Invalid gym ID"),
});

module.exports = (req, res, next) => {
    const result = gymIdSchema.safeParse(req.params);

    if (!result.success) {
        return next(
            new appError(
                result.error.issues[0]?.message || "Invalid gym ID",
                400
            )
        );
    }

    next();
};