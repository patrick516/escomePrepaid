-- Customer: split `name` into firstName/lastName (backfill first) and add
-- ESCOM intake fields captured at meter configuration.
ALTER TABLE "Customer" ADD COLUMN "firstName" TEXT;
ALTER TABLE "Customer" ADD COLUMN "lastName" TEXT;

UPDATE "Customer"
SET "firstName" = split_part(name, ' ', 1),
    "lastName"  = CASE
                    WHEN position(' ' in name) > 0
                    THEN trim(substr(name, position(' ' in name) + 1))
                    ELSE ''
                  END;

ALTER TABLE "Customer" ALTER COLUMN "firstName" SET NOT NULL;
ALTER TABLE "Customer" ALTER COLUMN "lastName" SET NOT NULL;
ALTER TABLE "Customer" DROP COLUMN "name";

-- Enums for the new customer/meter fields (create before referencing).
CREATE TYPE "ServiceCategory" AS ENUM ('DOMESTIC', 'GENERAL', 'INDUSTRIAL', 'AGRICULTURE', 'ESSENTIAL');

ALTER TABLE "Customer" ADD COLUMN "nationalId" TEXT;
ALTER TABLE "Customer" ADD COLUMN "district" TEXT;
ALTER TABLE "Customer" ADD COLUMN "address" TEXT;
ALTER TABLE "Customer" ADD COLUMN "serviceCategory" "ServiceCategory";
ALTER TABLE "Customer" ADD COLUMN "tariffCode" TEXT;

-- Meter: STS configuration (tariff index + supply group code).
ALTER TABLE "Meter" ADD COLUMN "tariffIndex" TEXT NOT NULL DEFAULT '01';
ALTER TABLE "Meter" ADD COLUMN "sgc" TEXT;

-- Singleton system settings (vending mode: SANDBOX | LIVE).
CREATE TYPE "VendingMode" AS ENUM ('SANDBOX', 'LIVE');

CREATE TABLE "SystemSetting" (
    "id" TEXT NOT NULL DEFAULT 'global',
    "vendingMode" "VendingMode" NOT NULL DEFAULT 'SANDBOX',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SystemSetting_pkey" PRIMARY KEY ("id")
);
