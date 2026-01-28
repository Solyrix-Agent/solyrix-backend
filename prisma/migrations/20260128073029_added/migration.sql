/*
  Warnings:

  - Added the required column `sipStatusCode` to the `CallLogs` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "CallLogs" ADD COLUMN     "sipStatusCode" INTEGER NOT NULL;
