import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { env, isS3Ready, s3PublicBaseUrl } from '../../config/env.js';
import { AppError } from '../../shared/errors/AppError.js';
import { STORAGE_ERROR_CODES } from './storage.constants.js';

let s3Client: S3Client | null = null;

function assertAwsCredentials(): void {
  const accessKey = env.AWS_ACCESS_KEY_ID?.trim();
  const secret = env.AWS_SECRET_ACCESS_KEY?.trim();
  if (!accessKey || !secret) {
    throw new AppError(
      'AWS credentials are missing. Set AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY in .env for S3 uploads.',
      503,
      STORAGE_ERROR_CODES.STORAGE_UNAVAILABLE
    );
  }
}

function getS3Client(): S3Client {
  if (!isS3Ready()) {
    throw new AppError(
      'S3 is not configured. Set S3_BUCKET (real bucket name), AWS_REGION, and IAM access keys.',
      503,
      STORAGE_ERROR_CODES.STORAGE_UNAVAILABLE
    );
  }
  assertAwsCredentials();
  if (!s3Client) {
    s3Client = new S3Client({
      region: env.AWS_REGION,
      credentials: {
        accessKeyId: env.AWS_ACCESS_KEY_ID!.trim(),
        secretAccessKey: env.AWS_SECRET_ACCESS_KEY!.trim(),
      },
      followRegionRedirects: true,
    });
  }
  return s3Client;
}

function mapS3Error(err: unknown): AppError {
  if (err instanceof AppError) {
    return err;
  }
  const name = err instanceof Error ? err.name : '';
  const message = err instanceof Error ? err.message : 'S3 request failed.';
  if (name === 'CredentialsProviderError' || message.includes('credentials')) {
    return new AppError(
      'AWS credentials are invalid or missing. Check AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY.',
      503,
      STORAGE_ERROR_CODES.STORAGE_UNAVAILABLE
    );
  }
  if (name === 'NoSuchBucket' || message.includes('NoSuchBucket')) {
    return new AppError(
      `S3 bucket "${env.S3_BUCKET}" was not found. Verify S3_BUCKET and AWS_REGION.`,
      503,
      STORAGE_ERROR_CODES.STORAGE_UNAVAILABLE
    );
  }
  if (name === 'AccessDenied' || message.includes('AccessDenied')) {
    return new AppError(
      'S3 access denied. Ensure the IAM user can s3:PutObject and s3:DeleteObject on this bucket.',
      503,
      STORAGE_ERROR_CODES.STORAGE_UNAVAILABLE
    );
  }
  if (
    name === 'PermanentRedirect' ||
    message.includes('must be addressed using the specified endpoint')
  ) {
    return new AppError(
      `S3 region mismatch: set AWS_REGION in .env to the bucket's region (S3 console → bucket → Properties → AWS Region). Current AWS_REGION=${env.AWS_REGION}.`,
      503,
      STORAGE_ERROR_CODES.STORAGE_UNAVAILABLE
    );
  }
  return new AppError(message, 503, STORAGE_ERROR_CODES.STORAGE_UNAVAILABLE);
}

export function buildPublicObjectUrl(objectKey: string): string {
  if (s3PublicBaseUrl) {
    return `${s3PublicBaseUrl}/${objectKey}`;
  }
  return `https://${env.S3_BUCKET}.s3.${env.AWS_REGION}.amazonaws.com/${objectKey}`;
}

export const s3Service = {
  assertConfigured(): void {
    if (!isS3Ready()) {
      throw new AppError(
        'Object storage is not configured.',
        503,
        STORAGE_ERROR_CODES.STORAGE_UNAVAILABLE
      );
    }
    assertAwsCredentials();
  },

  async putObject(input: {
    key: string;
    body: Buffer;
    contentType: string;
  }): Promise<void> {
    try {
      await getS3Client().send(
        new PutObjectCommand({
          Bucket: env.S3_BUCKET!,
          Key: input.key,
          Body: input.body,
          ContentType: input.contentType,
        })
      );
    } catch (err) {
      throw mapS3Error(err);
    }
  },

  async deleteObject(key: string): Promise<void> {
    try {
      await getS3Client().send(
        new DeleteObjectCommand({
          Bucket: env.S3_BUCKET!,
          Key: key,
        })
      );
    } catch (err) {
      throw mapS3Error(err);
    }
  },

  async getObjectBuffer(key: string): Promise<Buffer> {
    try {
      const response = await getS3Client().send(
        new GetObjectCommand({
          Bucket: env.S3_BUCKET!,
          Key: key,
        })
      );
      const chunks: Uint8Array[] = [];
      const body = response.Body;
      if (!body || typeof body === 'string') {
        throw new AppError('Empty S3 object body.', 404, STORAGE_ERROR_CODES.INVALID_OBJECT_KEY);
      }
      for await (const chunk of body as AsyncIterable<Uint8Array>) {
        chunks.push(chunk);
      }
      return Buffer.concat(chunks);
    } catch (err) {
      throw mapS3Error(err);
    }
  },

  async getSignedDownloadUrl(key: string, expiresInSeconds = 900): Promise<string> {
    try {
      return await getSignedUrl(
        getS3Client(),
        new GetObjectCommand({
          Bucket: env.S3_BUCKET!,
          Key: key,
        }),
        { expiresIn: expiresInSeconds }
      );
    } catch (err) {
      throw mapS3Error(err);
    }
  },
};