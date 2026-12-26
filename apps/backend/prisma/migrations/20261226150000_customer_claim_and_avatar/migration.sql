-- Account activation marker: set when the customer creates their PIN in the
-- mobile app. Admin-provisioned customers stay null so they can be claimed.
ALTER TABLE "Customer" ADD COLUMN "claimedAt" TIMESTAMP(3);
-- Profile photo, stored as a small base64 data URI.
ALTER TABLE "Customer" ADD COLUMN "avatar" TEXT;
