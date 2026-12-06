const router = require("express").Router();
const gymController=require("../controller/gym.controller")
const authMiddleware=require("../middleware/auth.middleware");
const gymMiddleware = require("../middleware/gym.middleware");
const roleMiddleware=require("../middleware/role.middleware")
const planController=require("../controller/plan.Controller")
const subscriptionController=require("../controller/subscription.Controller")
const upload=require("../middleware/upload.middleware")
const exerciseController=require("../controller/exercise.controller")
const workoutController=require("../controller/workout.controller");
const progressController=require("../controller/progress.controller")
const aiController=require("../controller/ai.controller")  
const notificationController=require("../controller/notification.controller")


const validate = require("../middleware/validate.middleware");
const validateGymId = require("../middleware/validateGymId");

const {
    createGymSchema,
    joinGymSchema,
} = require("../validation/gym.validation");

const {
    createPlanSchema,
} = require("../validation/plan.validation");

const {
    createSubscriptionSchema,
    listGymSubscriptionsSchema,
} = require("../validation/subscription.validation");

const {
    createWorkoutSchema,
} = require("../validation/workout.validation");

const {
    addProgressSchema,
    getProgressSchema,
    weightTrendSchema,
} = require("../validation/progress.validation");

/**
 * @openapi
 * /api/gym/:
 *   post:
 *     tags:
 *       - Gym
 *     summary: Create a new gym
 *     description: Creates a new gym and assigns the authenticated user as the gym owner.
 *     security:
 *       - cookieAuth: []
 *
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateGymRequest'
 *
 *     responses:
 *       201:
 *         description: Gym created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Gym Created Successfully
 *                 data:
 *                   $ref: '#/components/schemas/GymResponse'
 *
 *       400:
 *         description: Invalid gym data
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *
 *       401:
 *         description: Authentication required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post("/",authMiddleware, validate(createGymSchema), gymController.createGym);


/**
 * @openapi
 * /api/gym/{gymId}/join:
 *   post:
 *     tags:
 *       - Gym
 *     summary: Join a gym
 *     description: Allows the authenticated user to join the specified gym as a MEMBER.
 *     security:
 *       - cookieAuth: []
 *
 *     parameters:
 *       - in: path
 *         name: gymId
 *         required: true
 *         description: ID of the gym to join
 *         schema:
 *           type: string
 *           format: uuid
 *         example: 550e8400-e29b-41d4-a716-446655440000
 *
 *     responses:
 *       201:
 *         description: User successfully joined the gym
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Memeber added Successfully
 *                 data:
 *                   $ref: '#/components/schemas/MembershipResponse'
 *
 *       400:
 *         description: Invalid gym ID or request
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *
 *       401:
 *         description: Authentication required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *
 *       404:
 *         description: Gym not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post("/:gymId/join",authMiddleware,validateGymId, validate(joinGymSchema), gymController.joinGym);

/**
 * @openapi
 * /api/gym/{gymId}/members:
 *   get:
 *     tags:
 *       - Gym
 *     summary: List members of a gym
 *     description: Returns the authenticated gym's membership roster. The caller must have OWNER or TRAINER membership in the requested gym. Platform roles do not grant access.
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: gymId
 *         required: true
 *         description: ID of the gym
 *         schema:
 *           type: string
 *           format: uuid
 *         example: 550e8400-e29b-41d4-a716-446655440000
 *     responses:
 *       200:
 *         description: Gym members fetched successfully; data is an empty array when no membership records exist
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               required: [message, data]
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Gym members fetched successfully
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/GymMemberResponse'
 *       400:
 *         description: Invalid gym ID
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Authentication required or JWT is invalid/expired
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       403:
 *         description: Caller is not a gym member or lacks OWNER/TRAINER gym role
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get("/:gymId/members",authMiddleware, validateGymId, gymMiddleware, roleMiddleware("OWNER","TRAINER"), gymController.getGymMembers)

/**
 * @openapi
 * /api/gym/{gymId}/plans:
 *   get:
 *     tags:
 *       - Gym
 *     summary: List membership plans for a gym
 *     description: Returns the plans for the specified gym, newest first. The authenticated user must have a membership in that gym. OWNER, TRAINER, and MEMBER gym roles may view plans.
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: gymId
 *         required: true
 *         description: ID of the gym
 *         schema:
 *           type: string
 *           format: uuid
 *         example: 550e8400-e29b-41d4-a716-446655440000
 *     responses:
 *       200:
 *         description: Plans fetched successfully; data is an empty array when the gym has no plans
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               required: [message, data]
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Plans fetched successfully
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/PlanResponse'
 *       400:
 *         description: Invalid gym ID
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Authentication required or JWT is invalid/expired
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       403:
 *         description: User does not have a membership in this gym
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *   post:
 *     tags:
 *       - Gym
 *     summary: Create a gym membership plan
 *     description: Creates a new membership plan for a gym. Only the gym OWNER can create plans.
 *     security:
 *       - cookieAuth: []
 *
 *     parameters:
 *       - in: path
 *         name: gymId
 *         required: true
 *         description: ID of the gym
 *         schema:
 *           type: string
 *           format: uuid
 *         example: 550e8400-e29b-41d4-a716-446655440000
 *
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreatePlanRequest'
 *
 *     responses:
 *       201:
 *         description: Plan created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Plan Created Succesfully
 *                 plan:
 *                   $ref: '#/components/schemas/PlanResponse'
 *
 *       400:
 *         description: Invalid plan data
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *
 *       401:
 *         description: Authentication required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *
 *       403:
 *         description: User is not a gym member or does not have OWNER role
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *
 *       409:
 *         description: Plan conflicts with an existing resource
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get("/:gymId/plans",authMiddleware, validateGymId, gymMiddleware,roleMiddleware("OWNER","TRAINER","MEMBER"),planController.getPlans)

router.post("/:gymId/plans",authMiddleware, validateGymId, gymMiddleware,roleMiddleware("OWNER"), validate(createPlanSchema),planController.createPlan)

/**
 * @openapi
 * /api/gym/{gymId}/subscribe/{planId}:
 *   post:
 *     tags:
 *       - Gym
 *     summary: Subscribe to a gym plan
 *     description: Creates an active subscription for the authenticated user. A gym membership is created automatically if the user is not already a member.
 *     security:
 *       - cookieAuth: []
 *
 *     parameters:
 *       - in: path
 *         name: gymId
 *         required: true
 *         description: ID of the gym
 *         schema:
 *           type: string
 *           format: uuid
 *         example: 550e8400-e29b-41d4-a716-446655440000
 *
 *       - in: path
 *         name: planId
 *         required: true
 *         description: ID of the membership plan
 *         schema:
 *           type: string
 *           format: uuid
 *         example: 9f2c1d4e-6a73-4b85-b921-123456789abc
 *
 *     responses:
 *       201:
 *         description: Subscription created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SubscriptionResponse'
 *
 *       400:
 *         description: Invalid plan for the specified gym
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *
 *       401:
 *         description: Authentication required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *
 *       404:
 *         description: Plan not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *
 *       409:
 *         description: User already has an active subscription
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post("/:gymId/subscribe/:planId",authMiddleware, validateGymId, validate(createSubscriptionSchema), subscriptionController.subscription);

/**
 * @openapi
 * /api/gym/{gymId}/subscriptions:
 *   get:
 *     tags:
 *       - Gym
 *     summary: List subscriptions for a gym
 *     description: Returns subscriptions for the requested gym, newest first. Only a user with OWNER membership in that gym may access this roster. Status is effective status, with ACTIVE records whose endDate has passed returned as EXPIRE.
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: gymId
 *         required: true
 *         description: ID of the gym
 *         schema:
 *           type: string
 *           format: uuid
 *         example: 550e8400-e29b-41d4-a716-446655440000
 *       - in: query
 *         name: status
 *         required: false
 *         description: Filter by effective subscription status
 *         schema:
 *           type: string
 *           enum: [ACTIVE, EXPIRE, CANCELLED]
 *     responses:
 *       200:
 *         description: Subscriptions fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               required: [message, data]
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Subscriptions fetched successfully
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/GymSubscriptionResponse'
 *       400:
 *         description: Invalid gym ID or status filter
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Authentication required or JWT is invalid/expired
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       403:
 *         description: Caller is not a member of the gym or does not have OWNER membership role
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get(
    "/:gymId/subscriptions",
    authMiddleware,
    validateGymId,
    validate(listGymSubscriptionsSchema),
    gymMiddleware,
    roleMiddleware("OWNER"),
    subscriptionController.listGymSubscriptions,
);

/**
 * @openapi
 * /api/gym/exercise/{gymId}:
 *   post:
 *     tags:
 *       - Gym
 *     summary: Create an exercise
 *     description: Creates a new exercise for the specified gym. Only gym owners and trainers can create exercises.
 *     security:
 *       - cookieAuth: []
 *
 *     parameters:
 *       - in: path
 *         name: gymId
 *         required: true
 *         description: ID of the gym
 *         schema:
 *           type: string
 *           format: uuid
 *         example: 550e8400-e29b-41d4-a716-446655440000
 *
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ExerciseRequest'
 *
 *     responses:
 *       201:
 *         description: Exercise created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Exercise Created Successfully
 *                 data:
 *                   $ref: '#/components/schemas/ExerciseResponse'
 *
 *       400:
 *         description: Invalid request
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *
 *       401:
 *         description: Authentication required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *
 *       403:
 *         description: User is not a member of the gym or does not have permission
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *
 *       501:
 *         description: Something went wrong while creating the exercise
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */

router.post("/exercise/:gymId",authMiddleware, validateGymId, gymMiddleware,roleMiddleware("OWNER","TRAINER"),exerciseController.exercise)

/**
 * @openapi
 * /api/gym/{gymId}/workout:
 *   post:
 *     tags:
 *       - Gym
 *     summary: Create a workout
 *     description: Creates a workout with one or more exercise logs for the authenticated user.
 *     security:
 *       - cookieAuth: []
 *
 *     parameters:
 *       - in: path
 *         name: gymId
 *         required: true
 *         description: ID of the gym
 *         schema:
 *           type: string
 *           format: uuid
 *         example: 550e8400-e29b-41d4-a716-446655440000
 *
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateWorkoutRequest'
 *
 *     responses:
 *       201:
 *         description: Workout created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Successfull creating workout
 *                 data:
 *                   $ref: '#/components/schemas/WorkoutResponse'
 *
 *       400:
 *         description: Invalid workout data
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *
 *       401:
 *         description: Authentication required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *
 *       403:
 *         description: User is not a member of the gym or does not have the required role
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */

router.post("/:gymId/workout",authMiddleware, validateGymId, gymMiddleware,roleMiddleware("OWNER","TRAINER","MEMBER"), validate(createWorkoutSchema), workoutController.createWorkout)

/**
 * @openapi
 * /api/gym/{gymId}/workouts:
 *   get:
 *     tags:
 *       - Gym
 *     summary: Get workouts
 *     description: Retrieves all workouts belonging to the authenticated user in the specified gym.
 *     security:
 *       - cookieAuth: []
 *
 *     parameters:
 *       - in: path
 *         name: gymId
 *         required: true
 *         description: ID of the gym
 *         schema:
 *           type: string
 *           format: uuid
 *         example: 550e8400-e29b-41d4-a716-446655440000
 *
 *     responses:
 *       200:
 *         description: Workouts fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Wokouts Fetch done
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/WorkoutResponse'
 *
 *       400:
 *         description: Invalid request or gym ID
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *
 *       401:
 *         description: Authentication required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *
 *       403:
 *         description: User is not a member of the gym or does not have the required role
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */

router.get("/:gymId/workouts",authMiddleware, validateGymId, gymMiddleware,roleMiddleware("OWNER","TRAINER","MEMBER"),workoutController.getWorkouts)

/**
 * @openapi
 * /api/gym/{gymId}/progress:
 *   post:
 *     tags:
 *       - Gym
 *     summary: Add progress
 *     description: Adds a progress record for the authenticated user in the specified gym. An optional progress image can also be uploaded.
 *     security:
 *       - cookieAuth: []
 *
 *     parameters:
 *       - in: path
 *         name: gymId
 *         required: true
 *         description: ID of the gym
 *         schema:
 *           type: string
 *           format: uuid
 *         example: 550e8400-e29b-41d4-a716-446655440000
 *
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             $ref: '#/components/schemas/ProgressRequest'
 *
 *     responses:
 *       200:
 *         description: Progress added successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Succesfull
 *                 data:
 *                   $ref: '#/components/schemas/ProgressResponse'
 *
 *       400:
 *         description: Invalid progress data or invalid uploaded file
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *
 *       401:
 *         description: Authentication required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *
 *       403:
 *         description: User is not a member of the gym or does not have the required role
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */

router.post("/:gymId/progress",authMiddleware, validateGymId, gymMiddleware,upload.single("image"),roleMiddleware("OWNER","TRAINER","MEMBER"), validate(addProgressSchema), progressController.addProgress)

/**
 * @openapi
 * /api/gym/{gymId}/getProgress:
 *   get:
 *     tags:
 *       - Gym
 *     summary: Get progress history
 *     description: Returns all progress records of the authenticated user for the specified gym.
 *     security:
 *       - cookieAuth: []
 *
 *     parameters:
 *       - in: path
 *         name: gymId
 *         required: true
 *         description: ID of the gym
 *         schema:
 *           type: string
 *           format: uuid
 *         example: 550e8400-e29b-41d4-a716-446655440000
 *
 *     responses:
 *       200:
 *         description: Progress history fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Succesfull
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/ProgressResponse'
 *
 *       401:
 *         description: Authentication required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *
 *       403:
 *         description: User is not a member of the gym or does not have the required role
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *
 *       404:
 *         description: Gym not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */

router.get("/:gymId/getProgress",authMiddleware, validateGymId, gymMiddleware,roleMiddleware("OWNER","TRAINER","MEMBER"),validate(getProgressSchema),progressController.getProgress);

/**
 * @openapi
 * /api/gym/{gymId}/weightTrend:
 *   get:
 *     tags:
 *       - Gym
 *     summary: Get weight trend
 *     description: Returns the authenticated user's weight history for the specified gym in chronological order.
 *     security:
 *       - cookieAuth: []
 *
 *     parameters:
 *       - in: path
 *         name: gymId
 *         required: true
 *         description: ID of the gym
 *         schema:
 *           type: string
 *           format: uuid
 *         example: 550e8400-e29b-41d4-a716-446655440000
 *
 *     responses:
 *       200:
 *         description: Weight trend fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Succesfull
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       date:
 *                         type: string
 *                         format: date-time
 *                         example: 2026-10-01T10:00:00.000Z
 *                       weight:
 *                         type: number
 *                         example: 78
 *
 *       401:
 *         description: Authentication required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *
 *       403:
 *         description: User is not a member of the gym or does not have the required role
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *
 *       404:
 *         description: Gym not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */

router.get("/:gymId/weightTrend",authMiddleware, validateGymId, gymMiddleware,roleMiddleware("OWNER","TRAINER","MEMBER"),validate(weightTrendSchema),progressController.getWeightTrend);

/**
 * @openapi
 * /api/gym/{gymId}/insights:
 *   get:
 *     tags:
 *       - Gym
 *     summary: Get AI fitness insights
 *     description: Generates rule-based and AI-based fitness insights and recommendations for the authenticated user.
 *     security:
 *       - cookieAuth: []
 *
 *     parameters:
 *       - in: path
 *         name: gymId
 *         required: true
 *         description: ID of the gym
 *         schema:
 *           type: string
 *           format: uuid
 *         example: 550e8400-e29b-41d4-a716-446655440000
 *
 *     responses:
 *       200:
 *         description: Fitness insights generated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 ruleData:
 *                   type: object
 *                   properties:
 *                     insights:
 *                       type: array
 *                       items:
 *                         type: string
 *                       example:
 *                         - Weight is decreasing consistently
 *                         - Workout consistency can be improved
 *                     recommendations:
 *                       type: array
 *                       items:
 *                         type: string
 *                       example:
 *                         - Continue your current diet
 *                         - Try to maintain a regular workout schedule
 *
 *                 aiInsights:
 *                   type: object
 *                   properties:
 *                     insights:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           type:
 *                             type: string
 *                             example: strength
 *                           message:
 *                             type: string
 *                             example: Your strength has improved over the last few workouts.
 *                           severity:
 *                             type: string
 *                             example: medium
 *                           source:
 *                             type: string
 *                             example: ai
 *
 *                     recommendations:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           action:
 *                             type: string
 *                             example: increase_training_volume
 *                           message:
 *                             type: string
 *                             example: Consider gradually increasing your training volume.
 *                           source:
 *                             type: string
 *                             example: ai
 *
 *       401:
 *         description: Authentication required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *
 *       403:
 *         description: User is not a member of the gym or does not have the required role
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *
 *       500:
 *         description: Failed to generate AI insights
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: Failed to generate insights
 */

router.get("/:gymId/insights",authMiddleware, validateGymId, gymMiddleware,roleMiddleware("OWNER","TRAINER","MEMBER"),aiController.getInsights);

/**
 * @openapi
 * /api/gym/notifications:
 *   get:
 *     tags:
 *       - Notifications
 *     summary: Get notifications
 *     description: Returns all notifications belonging to the authenticated user, ordered from newest to oldest.
 *     security:
 *       - cookieAuth: []
 *
 *     responses:
 *       200:
 *         description: Notifications fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   id:
 *                     type: string
 *                     format: uuid
 *                     example: 550e8400-e29b-41d4-a716-446655440000
 *                   userId:
 *                     type: string
 *                     format: uuid
 *                     example: 550e8400-e29b-41d4-a716-446655440001
 *                   gymId:
 *                     type: string
 *                     format: uuid
 *                     example: 550e8400-e29b-41d4-a716-446655440002
 *                   title:
 *                     type: string
 *                     example: Workout Reminder
 *                   message:
 *                     type: string
 *                     example: Do your workout today
 *                   type:
 *                     type: string
 *                     example: WORKOUT_REMINDER
 *                   isRead:
 *                     type: boolean
 *                     example: false
 *                   createdAt:
 *                     type: string
 *                     format: date-time
 *                     example: 2026-10-01T10:00:00.000Z
 *
 *       401:
 *         description: Authentication required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *
 *       500:
 *         description: Failed to fetch notifications
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: Failed to fetch notifications
 */

router.get("/notifications", authMiddleware, notificationController.getNotifications);

/**
 * @openapi
 * /api/gym/{notificationId}/read:
 *   patch:
 *     tags:
 *       - Notifications
 *     summary: Mark notification as read
 *     description: Marks a notification as read for the authenticated user.
 *     security:
 *       - cookieAuth: []
 *
 *     parameters:
 *       - in: path
 *         name: notificationId
 *         required: true
 *         description: ID of the notification
 *         schema:
 *           type: string
 *           format: uuid
 *         example: 550e8400-e29b-41d4-a716-446655440000
 *
 *     responses:
 *       200:
 *         description: Notification marked as read successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/MessageResponse'
 *
 *       401:
 *         description: Authentication required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *
 *       500:
 *         description: Failed to mark notification as read
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: Failed to mark notification as read
 */

router.patch(
  "/:notificationId/read",
  authMiddleware,
  notificationController.markAsRead
);


module.exports=router
