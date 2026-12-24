/*
  Warnings:

  - Added the required column `passwordHash` to the `Customer` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Customer" ADD COLUMN     "passwordHash" TEXT NOT NULL DEFAULT '';

-- Backfill the one existing test customer (Grace Phiri) with a known
-- password so she can log in from the mobile app: GracePass123!
UPDATE "Customer" SET "passwordHash" = '$2b$10$TWjco0OL8.tUUrz7PqbXxewyQzUvRVZzRTspXvr/WCa/mRf1KEqwa' WHERE "passwordHash" = '';

-- Drop the temporary default so every new row must supply a hash.
ALTER TABLE "Customer" ALTER COLUMN "passwordHash" DROP DEFAULT;
