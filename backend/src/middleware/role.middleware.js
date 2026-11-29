const appError=require("../utils/appError")

module.exports = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.membership.role)) {
      return next(
        new appError("Access Denied", 403)
      )
    }
    next();
  };
};