-- AlterTable
ALTER TABLE "DocumentTask" ALTER COLUMN "step" DROP DEFAULT;

-- CreateTable
CREATE TABLE "StorePerformance" (
    "id" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "revenue" DECIMAL(12,2) NOT NULL,
    "orders" INTEGER NOT NULL,
    "avgOrderValue" DECIMAL(10,2) NOT NULL,
    "customerCount" INTEGER NOT NULL,
    "conversionRate" DECIMAL(5,4) NOT NULL,
    "topProducts" JSONB NOT NULL,
    "channelData" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StorePerformance_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "StorePerformance_storeId_date_key" ON "StorePerformance"("storeId", "date");

-- AddForeignKey
ALTER TABLE "StorePerformance" ADD CONSTRAINT "StorePerformance_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
