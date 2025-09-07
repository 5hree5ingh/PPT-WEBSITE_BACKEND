-- Add user progress tracking columns
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS verified_email BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS sk_stats_uploaded BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS tournament_registered BOOLEAN DEFAULT FALSE;

-- Update existing users to have verified_email = true if they have stats_data
UPDATE users 
SET verified_email = TRUE 
WHERE stats_data IS NOT NULL AND stats_data != '';

-- Update existing users to have sk_stats_uploaded = true if they have stats_data
UPDATE users 
SET sk_stats_uploaded = TRUE 
WHERE stats_data IS NOT NULL AND stats_data != '';

-- Update existing users to have tournament_registered = true if they have tournament data
UPDATE users 
SET tournament_registered = TRUE 
WHERE tournament_data IS NOT NULL AND tournament_data != '';

