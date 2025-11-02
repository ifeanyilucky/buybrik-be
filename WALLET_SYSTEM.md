# BuyBrik Wallet System

A robust, secure wallet system for the BuyBrik tokenized real estate platform.

## Features

### 🔐 Security Features

- **Two-Factor Authentication (2FA)** - SMS, Email, or Authenticator app
- **Biometric Security** - Fingerprint/Face ID support
- **Transaction Limits** - Configurable daily, weekly, monthly, and single transaction limits
- **Withdrawal Limits** - Separate limits for withdrawals
- **Risk Scoring** - Automatic transaction risk assessment
- **Suspicious Activity Detection** - AI-powered fraud detection
- **IP Geolocation** - Track transaction locations
- **Rate Limiting** - Prevent abuse and DDoS attacks

### 💰 Multi-Currency Support

- **NGN (Nigerian Naira)** - Primary currency
- **USD (US Dollar)** - International transactions
- **USDC (USD Coin)** - Cryptocurrency support

### 🔄 Payment Methods

- **Paystack** - Nigerian payment gateway
- **Flutterwave** - Pan-African payment solution
- **Crypto (USDC)** - Cryptocurrency payments
- **Bank Transfer** - Direct bank transfers

### 📊 Transaction Management

- **Real-time Processing** - Instant transaction updates
- **Webhook Integration** - Automatic status updates
- **Retry Logic** - Failed transaction retry with exponential backoff
- **Transaction History** - Complete audit trail
- **Status Tracking** - Pending, Processing, Completed, Failed, Cancelled

### 🛡️ Compliance & Monitoring

- **KYC Integration** - Know Your Customer verification
- **Transaction Monitoring** - Real-time fraud detection
- **Audit Logging** - Complete transaction logs
- **Regulatory Compliance** - Built for financial regulations

## Architecture

### Database Models

#### Wallet Model

```typescript
interface IWallet {
  userId: string;
  walletId: string;
  balance: {
    NGN: number;
    USD: number;
    USDC: number;
  };
  security: {
    twoFactorEnabled: boolean;
    biometricEnabled: boolean;
    transactionLimits: {
      daily: number;
      weekly: number;
      monthly: number;
      single: number;
    };
    withdrawalLimits: {
      daily: number;
      weekly: number;
      monthly: number;
      single: number;
    };
    allowedPaymentMethods: string[];
    suspiciousActivityAlerts: boolean;
    securityScore: number;
  };
  totalDeposits: { NGN: number; USD: number; USDC: number };
  totalWithdrawals: { NGN: number; USD: number; USDC: number };
  totalInvested: { NGN: number; USD: number; USDC: number };
  totalEarnings: { NGN: number; USD: number; USDC: number };
  monthlyEarnings: { NGN: number; USD: number; USDC: number };
  propertiesCount: number;
  isActive: boolean;
  isLocked: boolean;
  kycLevel: number;
  kycStatus: "pending" | "verified" | "rejected";
}
```

#### Transaction Model

```typescript
interface ITransaction {
  walletId: string;
  userId: string;
  type:
    | "deposit"
    | "withdrawal"
    | "investment"
    | "income"
    | "refund"
    | "fee"
    | "transfer";
  amount: number;
  currency: "NGN" | "USD" | "USDC";
  method: string;
  status: "pending" | "processing" | "completed" | "failed" | "cancelled";
  reference: string;
  fee: number;
  netAmount: number;
  riskScore: number;
  flagged: boolean;
  paymentProvider?: string;
  paymentProviderReference?: string;
  retryCount: number;
  errorMessage?: string;
  ipAddress?: string;
  location?: {
    country?: string;
    city?: string;
    ip?: string;
  };
}
```

### API Endpoints

#### Wallet Management

- `GET /api/v1/wallet` - Get wallet information
- `GET /api/v1/wallet/stats` - Get wallet statistics
- `PUT /api/v1/wallet/security` - Update security settings

#### Transactions

- `POST /api/v1/wallet/add-funds` - Add funds to wallet
- `POST /api/v1/wallet/withdraw` - Withdraw funds from wallet
- `GET /api/v1/wallet/transactions` - Get transaction history
- `GET /api/v1/wallet/transactions/:reference` - Get specific transaction

#### Webhooks

- `POST /api/v1/webhooks/paystack` - Paystack webhook handler
- `POST /api/v1/webhooks/flutterwave` - Flutterwave webhook handler
- `POST /api/v1/webhooks/crypto` - Crypto webhook handler

## Security Implementation

### Authentication & Authorization

- JWT-based authentication
- Role-based access control
- Session management
- Token refresh mechanism

### Transaction Security

- **Input Validation** - Zod schema validation
- **Amount Limits** - Configurable transaction limits
- **Currency Validation** - Supported currency checks
- **Method Validation** - Allowed payment method verification
- **Risk Assessment** - Automatic risk scoring
- **Fraud Detection** - Suspicious activity monitoring

### Data Protection

- **Encryption** - Sensitive data encryption
- **Hashing** - Password and token hashing
- **Audit Logging** - Complete transaction logs
- **Data Sanitization** - Input sanitization
- **SQL Injection Prevention** - Parameterized queries

## Payment Integration

### Paystack Integration

```typescript
// Initialize payment
const payment = await paymentService.processPayment(transaction, "paystack");

// Webhook verification
const isValid = await paymentService.verifyWebhook(
  "paystack",
  payload,
  signature
);
```

### Flutterwave Integration

```typescript
// Initialize payment
const payment = await paymentService.processPayment(transaction, "flutterwave");

// Webhook verification
const isValid = await paymentService.verifyWebhook(
  "flutterwave",
  payload,
  signature
);
```

### Crypto Integration

```typescript
// Initialize payment
const payment = await paymentService.processPayment(transaction, "crypto");

// Webhook verification
const isValid = await paymentService.verifyWebhook(
  "crypto",
  payload,
  signature
);
```

## Error Handling

### Transaction Errors

- **Insufficient Balance** - Check before withdrawal
- **Limit Exceeded** - Transaction limit validation
- **Payment Failed** - Payment provider errors
- **Network Errors** - Retry with exponential backoff
- **Validation Errors** - Input validation failures

### Security Errors

- **Invalid Token** - Authentication failures
- **Rate Limit Exceeded** - Too many requests
- **Suspicious Activity** - Fraud detection alerts
- **Account Locked** - Security lockouts

## Monitoring & Analytics

### Transaction Monitoring

- Real-time transaction tracking
- Failed transaction alerts
- Suspicious activity detection
- Performance metrics

### Security Monitoring

- Login attempt tracking
- Failed authentication alerts
- Unusual activity detection
- Security score tracking

### Business Analytics

- Transaction volume analysis
- Revenue tracking
- User behavior analysis
- Payment method preferences

## Setup Instructions

### 1. Environment Variables

```bash
# Payment Provider Configuration
PAYSTACK_SECRET_KEY=sk_test_your_paystack_secret_key
PAYSTACK_PUBLIC_KEY=pk_test_your_paystack_public_key
PAYSTACK_WEBHOOK_SECRET=your_paystack_webhook_secret

FLUTTERWAVE_SECRET_KEY=sk_test_your_flutterwave_secret_key
FLUTTERWAVE_PUBLIC_KEY=pk_test_your_flutterwave_public_key
FLUTTERWAVE_WEBHOOK_SECRET=your_flutterwave_webhook_secret

CRYPTO_API_KEY=your_crypto_api_key
CRYPTO_WEBHOOK_SECRET=your_crypto_webhook_secret

# App Configuration
APP_URL=http://localhost:5000
```

### 2. Database Setup

```bash
# Install dependencies
npm install

# Build the project
npm run build

# Start the server
npm start
```

### 3. Webhook Configuration

Configure webhook URLs in your payment provider dashboards:

- Paystack: `https://yourdomain.com/api/v1/webhooks/paystack`
- Flutterwave: `https://yourdomain.com/api/v1/webhooks/flutterwave`
- Crypto: `https://yourdomain.com/api/v1/webhooks/crypto`

## Testing

### Unit Tests

```bash
npm test
```

### Integration Tests

```bash
npm run test:integration
```

### Security Tests

```bash
npm run test:security
```

## Deployment

### Production Checklist

- [ ] Environment variables configured
- [ ] Database migrations run
- [ ] SSL certificates installed
- [ ] Webhook URLs configured
- [ ] Monitoring setup
- [ ] Backup strategy implemented
- [ ] Security audit completed

### Docker Deployment

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY dist ./dist
EXPOSE 5000
CMD ["node", "dist/server.js"]
```

## Compliance

### Regulatory Requirements

- **KYC/AML** - Know Your Customer and Anti-Money Laundering
- **PCI DSS** - Payment Card Industry Data Security Standard
- **GDPR** - General Data Protection Regulation
- **Local Regulations** - Nigerian financial regulations

### Audit Trail

- Complete transaction logging
- User activity tracking
- Security event logging
- Compliance reporting

## Support

### Documentation

- API documentation available at `/api/docs`
- Webhook documentation in payment provider docs
- Security guidelines in `/docs/security.md`

### Contact

- Technical support: tech@buybrik.com
- Security issues: security@buybrik.com
- Compliance questions: compliance@buybrik.com

## Changelog

### v1.0.0 (Current)

- Initial wallet system implementation
- Multi-currency support
- Payment provider integration
- Security features
- Webhook handling
- Mobile app integration

### Future Enhancements

- Real-time notifications
- Advanced fraud detection
- Multi-wallet support
- DeFi integration
- Cross-border payments
- Advanced analytics
