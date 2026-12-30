import { StateMaster } from './state.model.js';
import { INDIAN_STATES_SEED } from './state.seed-data.js';

export async function seedStateMasterIfEmpty(): Promise<void> {
  const count = await StateMaster.estimatedDocumentCount();
  if (count > 0) return;

  await StateMaster.insertMany(
    INDIAN_STATES_SEED.map((row) => ({
      _id: row.code,
      code: row.code,
      name: row.name,
      isActive: true,
    }))
  );
}