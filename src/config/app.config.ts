import * as dotenv from 'dotenv';

// Loaded here too (as in the original) so any import order sees the env.
dotenv.config({ quiet: true });

const appConfig = {
  port: process.env.PORT,
  JWT_SECRET: process.env.JWT_SECRET,
  jwt_expiry: process.env.JWT_EXPIRY,
  brcrypt_salt_rounds: process.env.BCRYPT_SALT_ROUNDS,
  otp_expiry: process.env.OTP_EXPIRY,
  // AWS S3 for all uploads. Credentials come from AWS_ACCESS_KEY_ID/AWS_SECRET_ACCESS_KEY or the EC2 role.
  s3: {
    region: process.env.AWS_REGION || 'ap-south-1',
    bucket: process.env.AWS_S3_BUCKET as string,
    // Optional CDN (e.g. CloudFront) in front of the public prefixes.
    publicUrl: process.env.S3_PUBLIC_URL,
  },
  database_url: process.env.DATABASE_URL,
  // fix: services defaulted to appConfig.pagination.defaultLimit, which was undefined
  pagination: { defaultLimit: 10 },
  // OTP SMS gateway (omni.myctrlbox.com).
  sms: {
    apiUrl: process.env.SMS_API_URL,
    username: process.env.SMS_USERNAME,
    password: process.env.SMS_PASSWORD,
    from: process.env.SMS_FROM,
    dltContentId: process.env.SMS_DLT_CONTENT_ID,
  },
  // Resend transactional email; booking notifications go to the user plus bookingNotifyTo.
  email: {
    resendKey: process.env.RESEND_KEY,
    from: process.env.RESEND_FROM,
    bookingNotifyTo: process.env.BOOKING_NOTIFY_EMAIL,
  },
  // Razorpay orders + signature verification for online booking payments.
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID,
    keySecret: process.env.RAZORPAY_KEY_SECRET,
  },
};

export default appConfig;
