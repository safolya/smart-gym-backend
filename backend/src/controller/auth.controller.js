
const authService=require("../services/auth.service")



exports.register=async(req,res,next)=>{
    try {
        const user=await authService.register(req.body);
        res.status(201).json({
            message:"User Succesfully Register",
            user
        })
    } catch (error) {
        next(error);
    }
}

exports.login=async(req,res,next)=>{
    try {
        const data=await authService.login(req.body);
        res.cookie("token",data,{
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    maxAge: 24 * 60 * 60 * 1000,
})
        res.json({
            message:"User succesfully loged In",
        })
    } catch (error) {
        next(error);
    }
}

exports.me=async(req,res,next)=>{
    try {
        const currentUser=await authService.getCurrentUser(req.user.id);
        res.status(200).json(currentUser);
    } catch (error) {
        next(error);
    }
}

exports.logout = async (req, res, next) => {
    try {
        res.clearCookie("token", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite:
                process.env.NODE_ENV === "production"
                    ? "none"
                    : "lax",
        });

        res.status(200).json({
            message: "User successfully logged out",
        });

    } catch (error) {
        next(error);
    }
};
