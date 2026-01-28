/*
  Warnings:

  - Added the required column `channelCount` to the `BatchCall` table without a default value. This is not possible if the table is not empty.
  - Added the required column `fromNumber` to the `BatchCall` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "BatchCall" ADD COLUMN     "channelCount" INTEGER NOT NULL,
ADD COLUMN     "fromNumber" TEXT NOT NULL,
ADD COLUMN     "toNumbers" TEXT[];
