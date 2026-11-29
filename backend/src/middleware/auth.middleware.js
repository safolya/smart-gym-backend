const jwt=require('jsonwebtoken');
const appError=require("../utils/appError")

module.exports=(req,res,next)=>{
    try {
        const token=req.cookies.token;
        if(!token){
            throw new appError("Authentication required", 401);
        }
        const decoded=jwt.verify(token,process.env.JWT_SECRET,{
        algorithms: ["HS256"]
    });
        req.user=decoded;
        next();

    } catch (error) {
        if(error instanceof appError){
            return next(error);
        }

        if (error.name === "TokenExpiredError") {
            return next(
                new appError("Token expired", 401)
            );
        }

        if (
            error.name === "JsonWebTokenError" ||
            error.name === "NotBeforeError"
        ) {
            return next(
                new appError("Invalid token", 401)
            );
        }

        next(error);
    }
}