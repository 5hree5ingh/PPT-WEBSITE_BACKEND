const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

async function addUserProgressColumns() {
  try {
    console.log('Adding user progress tracking columns...');
    
    // Add columns
    await pool.query(`
      ALTER TABLE users 
      ADD COLUMN IF NOT EXISTS verified_email BOOLEAN DEFAULT FALSE,
      ADD COLUMN IF NOT EXISTS sk_stats_uploaded BOOLEAN DEFAULT FALSE,
      ADD COLUMN IF NOT EXISTS tournament_registered BOOLEAN DEFAULT FALSE
    `);
    
    console.log('✅ Added user progress columns');
    
    // Update existing users based on actual data
    const updateVerified = await pool.query(`
      UPDATE users 
      SET verified_email = TRUE 
      WHERE is_verified = TRUE
    `);
    console.log(`✅ Updated ${updateVerified.rowCount} users with verified_email = true`);
    
    const updateStats = await pool.query(`
      UPDATE users 
      SET sk_stats_uploaded = TRUE 
      WHERE id IN (SELECT DISTINCT user_id FROM user_stats)
    `);
    console.log(`✅ Updated ${updateStats.rowCount} users with sk_stats_uploaded = true`);
    
    const updateTournament = await pool.query(`
      UPDATE users 
      SET tournament_registered = TRUE 
      WHERE id IN (SELECT DISTINCT user_id FROM tournament_registrations WHERE registered = TRUE)
    `);
    console.log(`✅ Updated ${updateTournament.rowCount} users with tournament_registered = true`);
    
    console.log('🎉 User progress columns migration completed successfully!');
    
  } catch (error) {
    console.error('❌ Error adding user progress columns:', error);
  } finally {
    await pool.end();
  }
}

addUserProgressColumns();
