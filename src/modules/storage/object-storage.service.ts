/** S3-only object storage (users, categories, logo, …). */
export {
  buildPublicObjectUrl,
} from './s3.service.js';
import { s3Service } from './s3.service.js';

export function assertObjectStorageConfigured(): void {
  s3Service.assertConfigured();
}

export const objectStorage = {
  assertConfigured: assertObjectStorageConfigured,
  putObject: s3Service.putObject.bind(s3Service),
  deleteObject: s3Service.deleteObject.bind(s3Service),
  getObjectBuffer: s3Service.getObjectBuffer.bind(s3Service),
  getSignedDownloadUrl: s3Service.getSignedDownloadUrl.bind(s3Service),
};