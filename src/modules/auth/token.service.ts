import { randomUUID } from 'crypto';
import { SignJWT, jwtVerify } from 'jose';
import { env } from '../../config/env.js';
import { JWT_EXPIRY_SECONDS } from '../../shared/constants.js';

const secretKey = new TextEncoder().encode(env.JWT_SECRET);

export interface AccessTokenPayload {
  sub: string;
  jti: string;
}

export const tokenService = {
  newTokenId(): string {
    return randomUUID();
  },

  async signAccessToken(userId: string, jti: string): Promise<string> {
    return new SignJWT({})
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(userId)
      .setJti(jti)
      .setIssuer(env.JWT_ISSUER)
      .setAudience(env.JWT_AUDIENCE)
      .setIssuedAt()
      .setExpirationTime(`${JWT_EXPIRY_SECONDS}s`)
      .sign(secretKey);
  },

  async verifyAccessToken(token: string): Promise<AccessTokenPayload> {
    const { payload } = await jwtVerify(token, secretKey, {
      algorithms: ['HS256'],
      issuer: env.JWT_ISSUER,
      audience: env.JWT_AUDIENCE,
    });

    const sub = payload.sub;
    const jti = payload.jti;
    if (!sub || !jti) {
      throw new Error('Invalid token claims.');
    }

    return { sub, jti };
  },

  accessTokenExpiresAt(): Date {
    return new Date(Date.now() + JWT_EXPIRY_SECONDS * 1000);
  },
};