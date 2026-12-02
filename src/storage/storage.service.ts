import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Injectable } from '@nestjs/common';
import { ValidationError } from '../common/errors/app-errors';
import { logger } from '../common/logger/logger';
import { BUCKET, publicUrl, s3 } from './storage.client';

const SIGNED_URL_TTL_S = 60 * 60;

// AWS S3 uploads. Keys come from ./paths. Public objects return a permanent URL to store on the
// record; private ones (KYC, documents) return url: null and the key is stored instead, then turned
// into a short-lived signed URL on read via resolve().
@Injectable()
export class StorageService {
  async uploadImage(file: Express.Multer.File, key: string, opts: { private?: boolean } = {}) {
    if (!file) throw new ValidationError('No file provided');
    try {
      await s3().send(
        new PutObjectCommand({ Bucket: BUCKET, Key: key, Body: file.buffer, ContentType: file.mimetype }),
      );
      const url = opts.private ? null : publicUrl(key);
      logger.info('Image uploaded to S3', { key, private: !!opts.private, size: file.size });
      return { url, key, bucket: BUCKET, originalName: file.originalname, size: file.size, mimeType: file.mimetype };
    } catch (error) {
      logger.error('Failed to upload image to S3', { error: error.message, key, originalName: file.originalname });
      throw error;
    }
  }

  async deleteImage(key: string) {
    try {
      await s3().send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
      logger.info('Image deleted from S3', { key });
      return true;
    } catch (error) {
      logger.error('Failed to delete image from S3', { error: error.message, key });
      throw error;
    }
  }

  async getSignedUrl(key: string, expiresIn = SIGNED_URL_TTL_S) {
    try {
      return await getSignedUrl(s3(), new GetObjectCommand({ Bucket: BUCKET, Key: key }), { expiresIn });
    } catch (error) {
      logger.error('Failed to generate signed URL', { error: error.message, key });
      throw error;
    }
  }

  /** Stored image value -> URL a client can load: full URLs pass through, private keys get signed. */
  async resolve<T extends string | null | undefined>(value: T): Promise<T | string> {
    if (!value || /^https?:\/\//i.test(value)) return value;
    return this.getSignedUrl(value);
  }
}
