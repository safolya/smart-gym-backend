const authRespository=require("../repository/auth.Repository")
const bcrypt=require("bcrypt");
const jwt=require("jsonwebtoken");
const appError=require("../utils/appError")


exports.register=async({email,password})=>{
  try{

    const hashedPass=await bcrypt.hash(password,10);
    
    return await authRespository.createUser({email,password:hashedPass});
  }catch (error) {

        // Prisma unique constraint
        if (error.code === "P2002") {
            throw new appError("Email already registered", 409);
        }

        throw error;
    }
}

exports.login=async({email,password})=>{
   const user=await authRespository.findByEmail(email);
   if(!user){
    throw new appError("Incorrect credentials", 401);
   }

   const isMatch=await bcrypt.compare(password,user.password);

   if(!isMatch){
    throw new appError("Incorrect credentials", 401);
   }

   const token=jwt.sign({
     id:user.id,role:user.role
   },process.env.JWT_SECRET,
   {
    expiresIn:"1d",
    algorithm:"HS256"
   }

)

return token;
}

exports.getCurrentUser=async(userId)=>{
   const currentUser=await authRespository.findCurrentUserById(userId);

   if(!currentUser){
      throw new appError("Authentication required",401);
   }

   const {Membership,...user}=currentUser;

   return {
      user,
      memberships:Membership.map(({role,Gym})=>({
         gymId:Gym.id,
         gymName:Gym.name,
         role
      }))
   };
}


