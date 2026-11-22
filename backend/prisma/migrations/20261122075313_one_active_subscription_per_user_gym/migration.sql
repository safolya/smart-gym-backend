/*
  Warnings:

  - A unique constraint covering the columns `[userId,gymId]` on the table `Subscription` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "Subscription_one_active_per_user_gym" ON "Subscription"("userId", "gymId") WHERE (status = 'ACTIVE');
