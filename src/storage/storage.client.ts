import { S3Client } from '@aws-sdk/client-s3';
import multer from 'multer';
import appConfig from '../config/app.config';
import { ValidationError } from '../common/errors/app-errors';

let client: S3Client | undefined;

// Lazy so the app boots without S3 env; credentials come from the SDK's default chain
// (AWS_ACCESS_KEY_ID/AWS_SECRET_ACCESS_KEY locally, the instance role on EC2).
export function s3(): S3Client {
  client ??= new S3Client({ region: appConfig.s3.region });
  return client;
}

export const BUCKET = appConfig.s3.bucket;

/** Public URL of an object under a public prefix (services/, bookings/, profiles/<x>/photo/). */
export const publicUrl = (key: string) =>
  `${(appConfig.s3.publicUrl || `https://${BUCKET}.s3.${appConfig.s3.region}.amazonaws.com`).replace(/\/$/, '')}/${key}`;

// Files are buffered in memory and pushed to S3 by StorageService.
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
    files: 3,
  },
  fileFilter: (_req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new ValidationError('Only JPEG, PNG, and WebP images are allowed'));
    }
  },
});
