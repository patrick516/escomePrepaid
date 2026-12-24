-- AlterTable
ALTER TABLE "Meter" ADD COLUMN     "unitsBalance" DECIMAL(65,30) NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Transaction" ADD COLUMN     "phase2Demo" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "redeemedAt" TIMESTAMP(3);
