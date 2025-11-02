# BuyBrik Backend API

A robust Node.js backend API for the BuyBrik mobile application, built with Express.js, MongoDB, and comprehensive authentication features.

## 🚀 Features

- **User Authentication**: Signup, login, OTP verification
- **Security**: JWT tokens, password hashing, rate limiting
- **Email Service**: OTP delivery and password reset emails
- **Validation**: Comprehensive request validation with Joi
- **Error Handling**: Consistent error responses
- **Database**: MongoDB with Mongoose ODM
- **Security Middleware**: Helmet, CORS, rate limiting

## 📋 Prerequisites

- Node.js (v16 or higher)
- MongoDB (local or cloud)
- npm or yarn

## 🛠️ Installation

1. **Clone the repository**

   ```bash
   cd backend
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Environment Setup**

   ```bash
   cp env.example .env
   ```

   Update the `.env` file with your configuration:

   ```env
   # Server Configuration
   PORT=5000
   NODE_ENV=development

   # MongoDB Configuration
   MONGODB_URI=mongodb://localhost:27017/buybrik

   # JWT Configuration
   JWT_SECRET=your-super-secret-jwt-key-here
   JWT_EXPIRE=7d
   JWT_REFRESH_SECRET=your-refresh-token-secret
   JWT_REFRESH_EXPIRE=30d

   # Email Configuration
   EMAIL_HOST=smtp.gmail.com
   EMAIL_PORT=587
   EMAIL_USER=your-email@gmail.com
   EMAIL_PASS=your-app-password
   EMAIL_FROM=noreply@buybrik.com

   # OTP Configuration
   OTP_EXPIRE_MINUTES=10
   OTP_LENGTH=4
   ```

4. **Start the server**

   ```bash
   # Development
   npm run dev

   # Production
   npm start
   ```

## 📚 API Documentation

### Authentication Endpoints

#### 1. User Registration

```http
POST /api/v1/auth/signup
Content-Type: application/json

{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john@example.com",
  "phone": "+2348012345678",
  "password": "SecurePass123!",
  "confirmPassword": "SecurePass123!"
}
```

**Response:**

```json
{
  "success": true,
  "message": "Account created successfully. Please verify your email.",
  "data": {
    "user": {
      "id": "user_id",
      "firstName": "John",
      "lastName": "Doe",
      "email": "john@example.com",
      "phone": "+2348012345678",
      "isEmailVerified": false,
      "createdAt": "2024-01-01T00:00:00.000Z"
    },
    "token": "jwt_token",
    "refreshToken": "refresh_token",
    "requiresVerification": true
  }
}
```

#### 2. User Login

```http
POST /api/v1/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "SecurePass123!"
}
```

**Response:**

```json
{
  "success": true,
  "message": "Login successful. Please verify your email.",
  "data": {
    "user": {
      "id": "user_id",
      "firstName": "John",
      "lastName": "Doe",
      "email": "john@example.com",
      "isEmailVerified": false
    },
    "token": "jwt_token",
    "refreshToken": "refresh_token",
    "requiresVerification": true
  }
}
```

#### 3. OTP Verification

```http
POST /api/v1/auth/verify-otp
Content-Type: application/json

{
  "email": "john@example.com",
  "otp": "1234"
}
```

**Response:**

```json
{
  "success": true,
  "message": "Email verified successfully",
  "data": {
    "user": {
      "id": "user_id",
      "firstName": "John",
      "lastName": "Doe",
      "email": "john@example.com",
      "isEmailVerified": true
    },
    "token": "jwt_token",
    "refreshToken": "refresh_token",
    "requiresVerification": false
  }
}
```

#### 4. Resend OTP

```http
POST /api/v1/auth/resend-otp
Content-Type: application/json

{
  "email": "john@example.com",
  "type": "email_verification"
}
```

#### 5. Forgot Password

```http
POST /api/v1/auth/forgot-password
Content-Type: application/json

{
  "email": "john@example.com"
}
```

#### 6. Reset Password

```http
POST /api/v1/auth/reset-password
Content-Type: application/json

{
  "token": "reset_token",
  "password": "NewSecurePass123!",
  "confirmPassword": "NewSecurePass123!"
}
```

#### 7. Refresh Token

```http
POST /api/v1/auth/refresh-token
Content-Type: application/json

{
  "refreshToken": "refresh_token"
}
```

#### 8. Get Current User

```http
GET /api/v1/auth/me
Authorization: Bearer jwt_token
```

#### 9. Logout

```http
POST /api/v1/auth/logout
Authorization: Bearer jwt_token
```

## 🔒 Security Features

### Password Requirements

- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number
- At least one special character

### Account Protection

- Account locking after 5 failed login attempts
- 2-hour lock duration
- Automatic unlock after lock period

### Rate Limiting

- 100 requests per 15 minutes per IP
- OTP resend rate limiting (1 minute cooldown)

### Token Security

- JWT tokens with configurable expiration
- Refresh tokens for secure token renewal
- Token validation middleware

## 📧 Email Templates

The system includes professionally designed email templates for:

- OTP verification
- Password reset

Templates are responsive and include security warnings.

## 🗄️ Database Models

### User Model

- Personal information (name, email, phone)
- Authentication data (password, verification status)
- Security features (login attempts, account lock)
- KYC information
- User preferences

### OTP Model

- Email/phone verification codes
- Automatic expiration
- Attempt tracking
- Rate limiting support

## 🛡️ Error Handling

All endpoints return consistent error responses:

```json
{
  "success": false,
  "message": "Error description",
  "error": "ERROR_CODE",
  "details": ["Additional error details"]
}
```

Common error codes:

- `VALIDATION_ERROR`: Request validation failed
- `USER_EXISTS`: Email already registered
- `INVALID_CREDENTIALS`: Wrong email/password
- `ACCOUNT_LOCKED`: Account temporarily locked
- `INVALID_OTP`: Wrong or expired OTP
- `TOKEN_EXPIRED`: JWT token expired

## 🧪 Testing

```bash
# Run tests
npm test

# Run tests with coverage
npm run test:coverage
```

## 📦 Production Deployment

1. **Environment Variables**

   - Set `NODE_ENV=production`
   - Use production MongoDB URI
   - Configure email service
   - Set strong JWT secrets

2. **Security Checklist**

   - Enable HTTPS
   - Configure CORS properly
   - Set up monitoring
   - Enable logging
   - Configure backup strategy

3. **Performance**
   - Enable MongoDB indexing
   - Configure rate limiting
   - Set up caching (Redis recommended)
   - Monitor API performance

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support, email support@buybrik.com or create an issue in the repository.
