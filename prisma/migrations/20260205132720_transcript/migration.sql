/*
  Warnings:

  - Added the required column `analytics` to the `CallLogs` table without a default value. This is not possible if the table is not empty.
  - Added the required column `report` to the `CallLogs` table without a default value. This is not possible if the table is not empty.
  - Added the required column `transcript` to the `CallLogs` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "CallLogs" ADD COLUMN     "analytics" JSONB NOT NULL,
ADD COLUMN     "report" JSONB NOT NULL,
ADD COLUMN     "transcript" JSONB NOT NULL;
