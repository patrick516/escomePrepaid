-- Profile fields for the first-run super admin registration (no seeding).
ALTER TABLE "Admin" ADD COLUMN "firstName" TEXT;
ALTER TABLE "Admin" ADD COLUMN "lastName" TEXT;
ALTER TABLE "Admin" ADD COLUMN "phone" TEXT;
ALTER TABLE "Admin" ADD COLUMN "location" TEXT;
ALTER TABLE "Admin" ADD COLUMN "position" TEXT;
