-- Remove the old is_verified column since we're using email_verified
ALTER TABLE users DROP COLUMN IF EXISTS is_verified;
