-- Add verification fields to users table
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS google_id VARCHAR(255) UNIQUE,
ADD COLUMN IF NOT EXISTS google_name VARCHAR(255),
ADD COLUMN IF NOT EXISTS google_picture TEXT,
ADD COLUMN IF NOT EXISTS email_verified BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS discord_verified BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS sk_stats_verified BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS registration_completed BOOLEAN DEFAULT FALSE;

-- Make password_hash nullable for Google users
ALTER TABLE users 
ALTER COLUMN password_hash DROP NOT NULL;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_users_google_id ON users(google_id);
CREATE INDEX IF NOT EXISTS idx_users_email_verified ON users(email_verified);
CREATE INDEX IF NOT EXISTS idx_users_discord_verified ON users(discord_verified);
CREATE INDEX IF NOT EXISTS idx_users_sk_stats_verified ON users(sk_stats_verified);
CREATE INDEX IF NOT EXISTS idx_users_registration_completed ON users(registration_completed);
