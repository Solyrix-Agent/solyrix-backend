/*
  Warnings:

  - Added the required column `userId` to the `Agents` table without a default value. This is not possible if the table is not empty.
  - Added the required column `userId` to the `BatchCall` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Agents" ADD COLUMN     "userId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "BatchCall" ADD COLUMN     "userId" TEXT NOT NULL;

-- AddForeignKey
ALTER TABLE "BatchCall" ADD CONSTRAINT "BatchCall_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Agents" ADD CONSTRAINT "Agents_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
