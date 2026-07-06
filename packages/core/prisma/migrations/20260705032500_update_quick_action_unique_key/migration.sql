-- Drop the old unique index on key
DROP INDEX "QuickAction_key_key";

-- Add composite unique constraint on key and storeId
ALTER TABLE "QuickAction" ADD CONSTRAINT "QuickAction_key_storeId_key" UNIQUE ("key", "storeId");
