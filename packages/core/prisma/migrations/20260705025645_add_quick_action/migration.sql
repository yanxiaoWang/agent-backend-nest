-- CreateEnum
CREATE TYPE "ActionType" AS ENUM ('MESSAGE', 'SKILL', 'WORKFLOW');

-- CreateTable
CREATE TABLE "QuickAction" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "icon" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "actionType" "ActionType" NOT NULL,
    "message" TEXT,
    "skillKey" TEXT,
    "workflowKey" TEXT,
    "parameters" JSONB,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "storeId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "QuickAction_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "QuickAction_key_key" ON "QuickAction"("key");

-- AddForeignKey
ALTER TABLE "QuickAction" ADD CONSTRAINT "QuickAction_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE SET NULL ON UPDATE CASCADE;
