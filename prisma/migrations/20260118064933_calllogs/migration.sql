/*
  Warnings:

  - Added the required column `roomname` to the `CallLogs` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "CallLogs" ADD COLUMN     "roomname" TEXT NOT NULL;
