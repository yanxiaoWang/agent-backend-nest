-- Add parentId to User table
ALTER TABLE "User" ADD COLUMN "parentId" TEXT;

-- Add parentId and poiId to Store table
ALTER TABLE "Store" ADD COLUMN "parentId" TEXT;
ALTER TABLE "Store" ADD COLUMN "poiId" TEXT;

-- Add unique constraint on poiId
ALTER TABLE "Store" ADD CONSTRAINT "Store_poiId_key" UNIQUE ("poiId");

-- Add parentId and poiId to StorePerformance table
ALTER TABLE "StorePerformance" ADD COLUMN "parentId" TEXT;
ALTER TABLE "StorePerformance" ADD COLUMN "poiId" TEXT;