import mongoose, { Schema, type Document } from 'mongoose';

export interface ICounter {
  _id: string;
  sequence: number;
  updatedAt: Date;
}

export type CounterDocument = ICounter & Document<string>;

const counterSchema = new Schema<CounterDocument>(
  {
    _id: { type: String, required: true },
    sequence: { type: Number, required: true, default: 0, min: 0 },
    updatedAt: { type: Date, required: true, default: () => new Date() },
  },
  { versionKey: false }
);

export const Counter = mongoose.model<CounterDocument>('Counter', counterSchema, 'counters');

export async function allocateNextSequence(counterKey: string): Promise<number> {
  const doc = await Counter.findByIdAndUpdate(
    counterKey,
    { $inc: { sequence: 1 }, $set: { updatedAt: new Date() } },
    { new: true, upsert: true }
  );
  if (!doc) {
    throw new Error(`Failed to allocate sequence for ${counterKey}`);
  }
  return doc.sequence;
}