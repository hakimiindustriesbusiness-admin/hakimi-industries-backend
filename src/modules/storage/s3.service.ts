import {
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { env, isS3Configured, s3PublicBaseUrl } from '../../config/env.js';
import { AppError } from '../../shared/errors/AppError.js';
import { STORAGE_ERROR_CODES } from './storage.constants.js';

let s3Client: S3Client | null = null;

function getS3Client(): S3Client {
  if (!isS3Configured) {
    throw new AppError(
      'Object storage is not configured.',
      503,
      STORAGE_ERROR_CODES.STORAGE_UNAVAILABLE
    );
  }
  if (!s3Client) {
    s3Client = new S3Client({
      region: env.AWS_REGION,
      credentials:
        env.AWS_ACCESS_KEY_ID && env.AWS_SECRET_ACCESS_KEY
          ? {
              accessKeyId: env.AWS_ACCESS_KEY_ID,
              secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
            }
          : undefined,
    });
  }
  return s3Client;
}

export function buildPublicObjectUrl(objectKey: string): string {
  if (s3PublicBaseUrl) {
    return `${s3PublicBaseUrl}/${objectKey}`;
  }
  return `https://${env.S3_BUCKET}.s3.${env.AWS_REGION}.amazonaws.com/${objectKey}`;
}

export const s3Service = {
  assertConfigured(): void {
    if (env.NODE_ENV === 'test') {
      return;
    }
    if (!isS3Configured) {
      throw new AppError(
        'Object storage is not configured.',
        503,
        STORAGE_ERROR_CODES.STORAGE_UNAVAILABLE
      );
    }
  },

  async putObject(input: {
    key: string;
    body: Buffer;
    contentType: string;
  }): Promise<void> {
    if (env.NODE_ENV === 'test' || !isS3Configured) {
      return;
    }
    await getS3Client().send(
      new PutObjectCommand({
        Bucket: env.S3_BUCKET!,
        Key: input.key,
        Body: input.body,
        ContentType: input.contentType,
      })
    );
  },

  async deleteObject(key: string): Promise<void> {
    if (env.NODE_ENV === 'test' || !isS3Configured) {
      return;
    }
    await getS3Client().send(
      new DeleteObjectCommand({
        Bucket: env.S3_BUCKET!,
        Key: key,
      })
    );
  },
};