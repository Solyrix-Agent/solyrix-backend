/*
  Warnings:

  - You are about to drop the `_CallLogsToUser` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `userId` to the `CallLogs` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "_CallLogsToUser" DROP CONSTRAINT "_CallLogsToUser_A_fkey";

-- DropForeignKey
ALTER TABLE "_CallLogsToUser" DROP CONSTRAINT "_CallLogsToUser_B_fkey";

-- AlterTable
ALTER TABLE "CallLogs" ADD COLUMN     "userId" TEXT NOT NULL;

-- DropTable
DROP TABLE "_CallLogsToUser";

-- AddForeignKey
ALTER TABLE "CallLogs" ADD CONSTRAINT "CallLogs_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
