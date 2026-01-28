-- CreateTable
CREATE TABLE "BatchCall" (
    "id" TEXT NOT NULL,
    "batchName" TEXT NOT NULL,
    "callCount" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "cost" DOUBLE PRECISION NOT NULL,
    "completionPercentage" DOUBLE PRECISION NOT NULL,
    "initiatedBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BatchCall_pkey" PRIMARY KEY ("id")
);
