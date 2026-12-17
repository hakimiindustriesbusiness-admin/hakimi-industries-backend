import type { Types } from 'mongoose';
import { Session } from './session.model.js';
import { tokenService } from './token.service.js';

export const sessionService = {
  async revokeAllActiveForUser(
    userId: Types.ObjectId,
    reason: string
  ): Promise<void> {
    const now = new Date();
    await Session.updateMany(
      { userId, isRevoked: false },
      {
        $set: {
          isRevoked: true,
          revokedAt: now,
          revocationReason: reason,
        },
      }
    );
  },

  async createActiveSession(
    userId: Types.ObjectId,
    tokenId: string,
    expiresAt: Date
  ): Promise<void> {
    await this.revokeAllActiveForUser(userId, 'replaced');
    try {
      await Session.create({
        userId,
        tokenId,
        expiresAt,
        isRevoked: false,
      });
    } catch (err: unknown) {
      if (
        typeof err === 'object' &&
        err !== null &&
        'code' in err &&
        (err as { code: number }).code === 11000
      ) {
        await this.revokeAllActiveForUser(userId, 'replaced');
        await Session.create({
          userId,
          tokenId,
          expiresAt,
          isRevoked: false,
        });
        return;
      }
      throw err;
    }
  },

  async revokeByTokenId(tokenId: string, reason: string): Promise<void> {
    await Session.updateOne(
      { tokenId, isRevoked: false },
      {
        $set: {
          isRevoked: true,
          revokedAt: new Date(),
          revocationReason: reason,
        },
      }
    );
  },

  async assertActiveSession(tokenId: string): Promise<void> {
    const session = await Session.findOne({ tokenId });
    if (!session || session.isRevoked) {
      throw new Error('SESSION_INVALID');
    }
    if (session.expiresAt.getTime() <= Date.now()) {
      throw new Error('SESSION_EXPIRED');
    }
  },

  buildLoginSession(): { tokenId: string; expiresAt: Date } {
    return {
      tokenId: tokenService.newTokenId(),
      expiresAt: tokenService.accessTokenExpiresAt(),
    };
  },
};