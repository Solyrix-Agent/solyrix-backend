/*
  Warnings:

  - Added the required column `sipStatus` to the `CallLogs` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "CallLogs" ADD COLUMN     "sipStatus" TEXT NOT NULL;
