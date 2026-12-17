import mongoose from 'mongoose';
import { env } from '../../config/env.js';

let connected = false;

function registerConnectionLifecycle(): void {
  if (mongoose.connection.listeners('disconnected').length > 0) return;
  mongoose.connection.on('disconnected', () => {
    connected = false;
  });
}

export async function connectDatabase(uri?: string): Promise<void> {
  if (connected && mongoose.connection.readyState === 1) return;
  mongoose.set('strictQuery', true);
  registerConnectionLifecycle();
  await mongoose.connect(uri ?? env.MONGODB_URI);
  connected = true;
}

export async function disconnectDatabase(): Promise<void> {
  if (!connected) return;
  await mongoose.disconnect();
  connected = false;
}