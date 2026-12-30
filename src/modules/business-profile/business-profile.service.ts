import { AppError } from '../../shared/errors/AppError.js';
import { StateMaster } from '../states/state.model.js';
import { BusinessProfile } from './business-profile.model.js';

const PROFILE_ID = 'default';

export interface RegisteredBusinessState {
  legalName: string;
  registeredStateCode: string;
  registeredStateName: string;
}

export async function getRegisteredBusinessState(): Promise<RegisteredBusinessState> {
  const profile = await BusinessProfile.findById(PROFILE_ID).lean();
  if (!profile) {
    throw new AppError(
      'Business profile is not configured. Seed the business_profiles collection or set BUSINESS_REGISTERED_STATE_CODE.',
      503,
      'BUSINESS_PROFILE_NOT_CONFIGURED'
    );
  }
  return {
    legalName: profile.legalName,
    registeredStateCode: profile.registeredStateCode,
    registeredStateName: profile.registeredStateName,
  };
}

export async function ensureDefaultBusinessProfile(): Promise<void> {
  const existing = await BusinessProfile.findById(PROFILE_ID);
  if (existing) return;

  const stateCode = process.env.BUSINESS_REGISTERED_STATE_CODE?.trim() || '24';
  const state = await StateMaster.findById(stateCode);
  if (!state) {
    return;
  }

  await BusinessProfile.create({
    _id: PROFILE_ID,
    legalName: process.env.BUSINESS_LEGAL_NAME?.trim() || 'Hakimi Industries',
    registeredStateCode: state.code,
    registeredStateName: state.name,
    updatedAt: new Date(),
  });
}

export async function resolvePlaceOfSupply(input: {
  placeOfSupplyStateCode: string;
  placeOfSupplyState?: string;
}): Promise<{ placeOfSupplyState: string; placeOfSupplyStateCode: string }> {
  const code = input.placeOfSupplyStateCode.trim();
  const state = await StateMaster.findOne({ code, isActive: true });
  if (!state) {
    throw new AppError('Invalid place of supply state code.', 400, 'INVALID_STATE_CODE');
  }
  const name = input.placeOfSupplyState?.trim() || state.name;
  if (name.toLowerCase() !== state.name.toLowerCase()) {
    throw new AppError(
      'Place of supply state name does not match state code.',
      400,
      'INVALID_STATE_NAME'
    );
  }
  return { placeOfSupplyState: state.name, placeOfSupplyStateCode: state.code };
}

export function determineSupplyType(
  registeredStateCode: string,
  placeOfSupplyStateCode: string
): 'intra_state' | 'inter_state' {
  return registeredStateCode === placeOfSupplyStateCode ? 'intra_state' : 'inter_state';
}