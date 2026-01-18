/*
  Warnings:

  - A unique constraint covering the columns `[roomname]` on the table `CallLogs` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "CallLogs_roomname_key" ON "CallLogs"("roomname");
