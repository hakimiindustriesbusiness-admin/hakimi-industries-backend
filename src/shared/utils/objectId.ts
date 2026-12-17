import mongoose from 'mongoose';
import { AppError } from '../errors/AppError.js';

export function assertValidObjectId(id: string, label = 'id'): mongoose.Types.ObjectId {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(`Invalid ${label}.`, 400, 'INVALID_OBJECT_ID');
  }
  return new mongoose.Types.ObjectId(id);
}