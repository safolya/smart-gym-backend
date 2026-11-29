const request = require("supertest");
const app = require("../app");
const notificationService = require("../services/notification.service");
const { NotificationType } = require("@prisma/client");
const prisma = require("../config/db");

const NOTIFICATION_TYPE = Object.values(NotificationType)[0];

const PASSWORD = "password123";

const unique = () =>
    `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;


const registerAndLogin = async (prefix) => {

    const email = `${prefix}_${unique()}@gmail.com`;

    const registerResponse = await request(app)
        .post("/api/auth/register")
        .send({
            email,
            password: PASSWORD,
        });

    expect(registerResponse.statusCode).toBe(201);


    const loginResponse = await request(app)
        .post("/api/auth/login")
        .send({
            email,
            password: PASSWORD,
        });

    expect(loginResponse.statusCode).toBe(200);

    expect(
        loginResponse.headers["set-cookie"]
    ).toBeDefined();


    return loginResponse.headers["set-cookie"];
};


const createGym = async (cookie, prefix = "Notification Gym") => {

    const response = await request(app)
        .post("/api/gym/")
        .set("Cookie", cookie)
        .send({
            name: `${prefix} ${unique()}`,
            location: "Kolkata",
        });


    expect(response.statusCode).toBe(201);

    return response.body.data;
};


const getUserIdFromEmail = async (email) => {
    const prisma = require("../config/db");

    return prisma.user.findUnique({
        where: {
            email,
        },
    });
};


const createNotification = async (
    userId,
    gymId,
    title = "Test Notification",
    message = "This is a test notification",
    idempotencyKey = undefined
) => {
    return notificationService.createNotification({
        userId,
        gymId,
        title,
        message,
        type: NOTIFICATION_TYPE,

        ...(idempotencyKey
            ? { idempotencyKey }
            : {}),
    });
};


describe("Notification API", () => {


    test(
        "should reject fetching notifications without authentication",
        async () => {

            const response = await request(app)
                .get("/api/gym/notifications");


            expect(response.statusCode).toBe(401);

            expect(
                response.body
            ).toHaveProperty("message");
        }
    );


    test(
        "should fetch notifications for the authenticated user",
        async () => {

            const cookie =
                await registerAndLogin(
                    "notification_fetch"
                );


            const gym =
                await createGym(cookie);


            const loginEmail =
                `notification_fetch_placeholder`;


            const loginResponse =
                await request(app)
                    .post("/api/auth/register")
                    .send({
                        email:
                            `notification_fetch_user_${unique()}@gmail.com`,
                        password: PASSWORD,
                    });


            expect(
                loginResponse.statusCode
            ).toBe(201);


            const userEmail =
                loginResponse.body.user.email;


            const user =
                await getUserIdFromEmail(
                    userEmail
                );


            const login =
                await request(app)
                    .post("/api/auth/login")
                    .send({
                        email: userEmail,
                        password: PASSWORD,
                    });


            expect(login.statusCode).toBe(200);


            const userCookie =
                login.headers["set-cookie"];


            await createNotification(
                user.id,
                gym.id,
                "Workout Reminder",
                "Do your workout today"
            );


            await createNotification(
                user.id,
                gym.id,
                "Progress Reminder",
                "Update your progress"
            );


            const response =
                await request(app)
                    .get("/api/gym/notifications")
                    .set(
                        "Cookie",
                        userCookie
                    );


            expect(response.statusCode).toBe(200);

            expect(
                Array.isArray(response.body)
            ).toBe(true);


            expect(
                response.body
            ).toHaveLength(2);


            expect(
                response.body[0]
            ).toHaveProperty("id");


            expect(
                response.body[0]
            ).toHaveProperty("title");


            expect(
                response.body[0]
            ).toHaveProperty("message");


            expect(
                response.body[0]
            ).toHaveProperty("isRead");


            expect(
                response.body[0].isRead
            ).toBe(false);

        }
    );


    test(
        "should return notifications ordered by newest first",
        async () => {

            const cookie =
                await registerAndLogin(
                    "notification_order"
                );


            const userEmail =
                `notification_order_user_${unique()}@gmail.com`;


            const register =
                await request(app)
                    .post("/api/auth/register")
                    .send({
                        email: userEmail,
                        password: PASSWORD,
                    });


            expect(register.statusCode).toBe(201);


            const login =
                await request(app)
                    .post("/api/auth/login")
                    .send({
                        email: userEmail,
                        password: PASSWORD,
                    });


            expect(login.statusCode).toBe(200);


            const userCookie =
                login.headers["set-cookie"];


            const user =
                await getUserIdFromEmail(
                    userEmail
                );


            const gym =
                await createGym(cookie);


            await createNotification(
                user.id,
                gym.id,
                "First",
                "First notification"
            );


            await new Promise(
                resolve => setTimeout(resolve, 20)
            );


            await createNotification(
                user.id,
                gym.id,
                "Second",
                "Second notification"
            );


            const response =
                await request(app)
                    .get("/api/gym/notifications")
                    .set(
                        "Cookie",
                        userCookie
                    );


            expect(response.statusCode).toBe(200);

            expect(
                response.body
            ).toHaveLength(2);


            expect(
                response.body[0].title
            ).toBe("Second");


            expect(
                response.body[1].title
            ).toBe("First");

        }
    );


    test(
        "should not return another user's notifications",
        async () => {

            const userOneEmail =
                `notification_user_one_${unique()}@gmail.com`;

            const userTwoEmail =
                `notification_user_two_${unique()}@gmail.com`;


            await request(app)
                .post("/api/auth/register")
                .send({
                    email: userOneEmail,
                    password: PASSWORD,
                });


            await request(app)
                .post("/api/auth/register")
                .send({
                    email: userTwoEmail,
                    password: PASSWORD,
                });


            const loginOne =
                await request(app)
                    .post("/api/auth/login")
                    .send({
                        email: userOneEmail,
                        password: PASSWORD,
                    });


            const loginTwo =
                await request(app)
                    .post("/api/auth/login")
                    .send({
                        email: userTwoEmail,
                        password: PASSWORD,
                    });


            expect(loginOne.statusCode).toBe(200);
            expect(loginTwo.statusCode).toBe(200);


            const cookieOne =
                loginOne.headers["set-cookie"];


            const cookieTwo =
                loginTwo.headers["set-cookie"];


            const userOne =
                await getUserIdFromEmail(
                    userOneEmail
                );


            const userTwo =
                await getUserIdFromEmail(
                    userTwoEmail
                );


            const gym =
                await createGym(cookieOne);


            await createNotification(
                userOne.id,
                gym.id,
                "User One Notification",
                "Private notification"
            );


            await createNotification(
                userTwo.id,
                gym.id,
                "User Two Notification",
                "Another private notification"
            );


            const responseOne =
                await request(app)
                    .get("/api/gym/notifications")
                    .set(
                        "Cookie",
                        cookieOne
                    );


            const responseTwo =
                await request(app)
                    .get("/api/gym/notifications")
                    .set(
                        "Cookie",
                        cookieTwo
                    );


            expect(responseOne.statusCode).toBe(200);
            expect(responseTwo.statusCode).toBe(200);


            expect(
                responseOne.body
            ).toHaveLength(1);


            expect(
                responseTwo.body
            ).toHaveLength(1);


            expect(
                responseOne.body[0].title
            ).toBe(
                "User One Notification"
            );


            expect(
                responseTwo.body[0].title
            ).toBe(
                "User Two Notification"
            );

        }
    );


    test(
        "should mark user's notification as read",
        async () => {

            const email =
                `notification_read_${unique()}@gmail.com`;


            await request(app)
                .post("/api/auth/register")
                .send({
                    email,
                    password: PASSWORD,
                });


            const login =
                await request(app)
                    .post("/api/auth/login")
                    .send({
                        email,
                        password: PASSWORD,
                    });


            expect(login.statusCode).toBe(200);


            const cookie =
                login.headers["set-cookie"];


            const user =
                await getUserIdFromEmail(email);


            const gym =
                await createGym(cookie);


            const notification =
                await createNotification(
                    user.id,
                    gym.id,
                    "Read Test",
                    "Mark this notification as read"
                );


            const response =
                await request(app)
                    .patch(
                        `/api/gym/${notification.id}/read`
                    )
                    .set(
                        "Cookie",
                        cookie
                    );


            expect(response.statusCode).toBe(200);


            expect(
                response.body
            ).toHaveProperty(
                "message",
                "Notification marked as read"
            );


            const notifications =
                await request(app)
                    .get("/api/gym/notifications")
                    .set(
                        "Cookie",
                        cookie
                    );


            expect(
                notifications.statusCode
            ).toBe(200);


            expect(
                notifications.body[0].isRead
            ).toBe(true);

        }
    );


    test(
        "should not mark another user's notification as read",
        async () => {

            const ownerEmail =
                `notification_owner_${unique()}@gmail.com`;

            const otherEmail =
                `notification_other_${unique()}@gmail.com`;


            await request(app)
                .post("/api/auth/register")
                .send({
                    email: ownerEmail,
                    password: PASSWORD,
                });


            await request(app)
                .post("/api/auth/register")
                .send({
                    email: otherEmail,
                    password: PASSWORD,
                });


            const ownerLogin =
                await request(app)
                    .post("/api/auth/login")
                    .send({
                        email: ownerEmail,
                        password: PASSWORD,
                    });


            const otherLogin =
                await request(app)
                    .post("/api/auth/login")
                    .send({
                        email: otherEmail,
                        password: PASSWORD,
                    });


            const ownerCookie =
                ownerLogin.headers["set-cookie"];


            const otherCookie =
                otherLogin.headers["set-cookie"];


            const owner =
                await getUserIdFromEmail(
                    ownerEmail
                );


            const other =
                await getUserIdFromEmail(
                    otherEmail
                );


            const gym =
                await createGym(ownerCookie);


            const notification =
                await createNotification(
                    owner.id,
                    gym.id,
                    "Private Notification",
                    "Only owner should read this"
                );


            const response =
                await request(app)
                    .patch(
                        `/api/gym/${notification.id}/read`
                    )
                    .set(
                        "Cookie",
                        otherCookie
                    );


            /*
             * Current controller returns 200 because the repository
             * uses updateMany and the service does not check the
             * number of affected rows.
             */
            expect(response.statusCode).toBe(200);


            const ownerNotifications =
                await request(app)
                    .get("/api/gym/notifications")
                    .set(
                        "Cookie",
                        ownerCookie
                    );


            expect(
                ownerNotifications.statusCode
            ).toBe(200);


            expect(
                ownerNotifications.body[0].isRead
            ).toBe(false);

        }
    );


    test(
        "should reject marking a notification as read without authentication",
        async () => {

            const fakeNotificationId =
                "00000000-0000-0000-0000-000000000000";


            const response =
                await request(app)
                    .patch(
                        `/api/gym/${fakeNotificationId}/read`
                    );


            expect(
                response.statusCode
            ).toBe(401);


            expect(
                response.body
            ).toHaveProperty("message");

        }
    );


    test(
        "should keep notification unread when another user attempts to read it",
        async () => {

            const userOneEmail =
                `notification_security_one_${unique()}@gmail.com`;

            const userTwoEmail =
                `notification_security_two_${unique()}@gmail.com`;


            await request(app)
                .post("/api/auth/register")
                .send({
                    email: userOneEmail,
                    password: PASSWORD,
                });


            await request(app)
                .post("/api/auth/register")
                .send({
                    email: userTwoEmail,
                    password: PASSWORD,
                });


            const loginOne =
                await request(app)
                    .post("/api/auth/login")
                    .send({
                        email: userOneEmail,
                        password: PASSWORD,
                    });


            const loginTwo =
                await request(app)
                    .post("/api/auth/login")
                    .send({
                        email: userTwoEmail,
                        password: PASSWORD,
                    });


            const cookieOne =
                loginOne.headers["set-cookie"];


            const cookieTwo =
                loginTwo.headers["set-cookie"];


            const userOne =
                await getUserIdFromEmail(
                    userOneEmail
                );


            const gym =
                await createGym(cookieOne);


            const notification =
                await createNotification(
                    userOne.id,
                    gym.id,
                    "Security Test",
                    "This must remain unread"
                );


            await request(app)
                .patch(
                    `/api/gym/${notification.id}/read`
                )
                .set(
                    "Cookie",
                    cookieTwo
                );


            const response =
                await request(app)
                    .get("/api/gym/notifications")
                    .set(
                        "Cookie",
                        cookieOne
                    );


            expect(
                response.statusCode
            ).toBe(200);


            expect(
                response.body[0].isRead
            ).toBe(false);

        }
    );

    test(
    "should not create duplicate notification when the same job is retried",
    async () => {
        // 1. Create a user
        const email = `idempotency_${unique()}@gmail.com`;

        const registerResponse = await request(app)
            .post("/api/auth/register")
            .send({
                email,
                password: PASSWORD,
            });

        expect(registerResponse.statusCode).toBe(201);

        // 2. Login
        const loginResponse = await request(app)
            .post("/api/auth/login")
            .send({
                email,
                password: PASSWORD,
            });

        expect(loginResponse.statusCode).toBe(200);

        const cookies = loginResponse.headers["set-cookie"];

        // 3. Get user and create gym
        const user = await getUserIdFromEmail(email);
        const gym = await createGym(cookies, "Idempotency Gym");

        expect(user).not.toBeNull();

        // 4. Generate a stable idempotency key
        const idempotencyKey = `test-notification:${unique()}`;

        // 5. First processing attempt
        const firstNotification = await createNotification(
            user.id,
            gym.id,
            "Membership Reminder",
            "Your membership is expiring soon.",
            idempotencyKey
        );

        // 6. Simulate the same job being retried
        const retriedNotification = await createNotification(
            user.id,
            gym.id,
            "Membership Reminder",
            "Your membership is expiring soon.",
            idempotencyKey
        );

        // 7. Both attempts must return the same notification
        expect(retriedNotification.id).toBe(
            firstNotification.id
        );

        // 8. Verify only one database record exists
        const notificationCount = await prisma.notification.count({
            where: {
                idempotencyKey,
            },
        });

        expect(notificationCount).toBe(1);
    },
    30000
);

});