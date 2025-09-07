# PPLS-6.0 Backend

This is the backend server for the Panchayat Point Premier League (PPLS-6.0) website.

## Features

- **User Authentication**: Signup, login, and email verification with OTP
- **Stats Management**: Save and retrieve user SmashKarts statistics
- **Tournament Registration**: Track user tournament registrations (PPL7: YES/NO)
- **Database Integration**: PostgreSQL with Neon DB hosting
- **Email Service**: OTP verification via email

## Setup Instructions

### 1. Environment Variables

Create a `.env` file in the backend directory with the following variables:

```env
# Database (Neon DB)
DATABASE_URL=postgresql://username:password@host:port/database

# JWT Secret
JWT_SECRET=your-super-secret-jwt-key-here

# Email Configuration (Gmail)
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password

# Server Configuration
PORT=5000
FRONTEND_URL=http://localhost:3000

# Environment
NODE_ENV=development
```

### 2. Database Setup

1. Create a Neon DB account at [neon.tech](https://neon.tech)
2. Create a new database project
3. Copy the connection string to your `.env` file
4. Run the database initialization script:

```bash
npm run init-db
```

### 3. Email Setup (Gmail)

1. Enable 2-factor authentication on your Gmail account
2. Generate an App Password:
   - Go to Google Account settings
   - Security → 2-Step Verification → App passwords
   - Generate a new app password for "Mail"
   - Use this password in your `.env` file

### 4. Install Dependencies

```bash
npm install
```

### 5. Start the Server

Development mode:
```bash
npm run dev
```

Production mode:
```bash
npm start
```

## API Endpoints

### Authentication
- `POST /api/auth/signup` - User registration
- `POST /api/auth/verify-otp` - Email verification
- `POST /api/auth/login` - User login
- `POST /api/auth/resend-otp` - Resend OTP
- `GET /api/auth/profile` - Get user profile

### Stats
- `POST /api/stats/save` - Save user stats
- `GET /api/stats/get` - Get user stats
- `DELETE /api/stats/delete` - Delete user stats

### Tournament
- `POST /api/tournament/register` - Register for tournament
- `POST /api/tournament/unregister` - Unregister from tournament
- `GET /api/tournament/status` - Get tournament registration status
- `GET /api/tournament/registrations` - Get all user registrations

## Database Schema

### Users Table
- `id` - Primary key
- `email` - User email (unique)
- `password_hash` - Hashed password
- `discord_username` - Discord username
- `is_verified` - Email verification status
- `otp` - OTP for verification
- `otp_expires_at` - OTP expiration time
- `created_at` - Account creation time
- `updated_at` - Last update time

### User Stats Table
- `id` - Primary key
- `user_id` - Foreign key to users table
- `sk_id` - SmashKarts ID
- `level` - Player level
- `kills` - Total kills
- `deaths` - Total deaths
- `games_played` - Total games played
- `kd` - Kill/Death ratio
- `cart_image` - Base64 cart image
- `description` - Player description
- `category` - Player category (1-4)
- `preferred_role` - Preferred role
- `created_at` - Stats creation time
- `updated_at` - Last update time

### Tournament Registrations Table
- `id` - Primary key
- `user_id` - Foreign key to users table
- `tournament_name` - Tournament name (e.g., "PPL7")
- `registered` - Registration status (YES/NO)
- `registration_date` - Registration timestamp

## Frontend Integration

The frontend is already integrated with the backend through:

1. **API Service** (`src/services/api.js`) - Handles all API calls
2. **Auth Context** (`src/contexts/AuthContext.js`) - Manages authentication state
3. **Email Verification** (`src/components/Auth/EmailVerification.js`) - OTP verification page
4. **Updated AuthModal** - Integrated with backend authentication
5. **Updated StatsUpload** - Saves stats to database and tracks tournament registration

## User Flow

1. **Signup**: User enters Discord username, email, password, confirm password
2. **Email Verification**: User receives OTP via email and verifies
3. **Stats Upload**: User uploads SmashKarts screenshot, stats are extracted and saved
4. **Tournament Registration**: User can register/unregister for PPL7 tournament
5. **Edit Info**: User can reupload stats by clicking "REUPLOAD SK STATS"

## Security Features

- Password hashing with bcrypt
- JWT token authentication
- CORS protection
- Input validation
- SQL injection prevention
- Rate limiting (recommended for production)

## Production Deployment

1. Set `NODE_ENV=production`
2. Use a production database
3. Set up proper CORS origins
4. Use environment-specific JWT secrets
5. Set up SSL/HTTPS
6. Configure proper logging
7. Set up monitoring and error tracking

## Troubleshooting

### Database Connection Issues
- Verify your DATABASE_URL is correct
- Check if your Neon DB project is active
- Ensure your IP is whitelisted (if required)

### Email Issues
- Verify Gmail app password is correct
- Check if 2FA is enabled on Gmail
- Test with a different email service if needed

### Authentication Issues
- Verify JWT_SECRET is set
- Check token expiration settings
- Ensure frontend and backend URLs match
