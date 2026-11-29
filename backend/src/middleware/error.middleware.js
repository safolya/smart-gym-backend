module.exports = (err, req, res, next) => {
    const statusCode =
        Number.isInteger(err.statusCode) &&
        err.statusCode >= 400 &&
        err.statusCode <= 599
            ? err.statusCode
            : 500;

    const isOperational = err.isOperational === true;

    if (statusCode >= 500) {
        console.error(err);
    } else {
        console.warn(err.message);
    }

    const message = isOperational
        ? err.message
        : "Internal server error";

    res.status(statusCode).json({
        success: false,
        message,
    });
};