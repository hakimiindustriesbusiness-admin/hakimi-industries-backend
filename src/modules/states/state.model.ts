import mongoose, { Schema, type Document } from 'mongoose';

export interface IStateMaster {
  code: string;
  name: string;
  isActive: boolean;
}

export type StateMasterDocument = IStateMaster & Document<string>;

const stateSchema = new Schema<StateMasterDocument>(
  {
    _id: { type: String, required: true },
    code: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  { versionKey: false, collection: 'states' }
);

stateSchema.index({ code: 1 }, { unique: true });
stateSchema.index({ name: 1 });

export const StateMaster = mongoose.model<StateMasterDocument>('StateMaster', stateSchema);