/*
  Warnings:

  - You are about to drop the column `registeredAt` on the `Meter` table. All the data in the column will be lost.
  - Added the required column `region` to the `Meter` table without a default value. This is not possible if the table is not empty.
  - Made the column `customerName` on table `Meter` required. This step will fail if there are existing NULL values in that column.

*/
-- CreateEnum
CREATE TYPE "Region" AS ENUM ('CENTRAL', 'NORTHERN', 'SOUTHERN', 'EASTERN');

-- CreateEnum
CREATE TYPE "KRN" AS ENUM ('KRN1', 'KRN2');

-- DropForeignKey
ALTER TABLE "Meter" DROP CONSTRAINT "Meter_customerId_fkey";

-- AlterTable
ALTER TABLE "Meter" DROP COLUMN "registeredAt",
ADD COLUMN     "accountNumber" TEXT,
ADD COLUMN     "claimedAt" TIMESTAMP(3),
ADD COLUMN     "krn" "KRN" NOT NULL DEFAULT 'KRN2',
ADD COLUMN     "provisionedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "region" "Region" NOT NULL DEFAULT 'SOUTHERN',
ALTER COLUMN "customerId" DROP NOT NULL,
ALTER COLUMN "customerName" SET NOT NULL;

-- Backfill-only default: existing test row (Grace Phiri, Blantyre) is
-- correctly SOUTHERN. Drop the default now so every future row must
-- specify a region explicitly, matching the Prisma schema exactly.
ALTER TABLE "Meter" ALTER COLUMN "region" DROP DEFAULT;

-- AddForeignKey
ALTER TABLE "Meter" ADD CONSTRAINT "Meter_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE SET NULL ON UPDATE CASCADE;
