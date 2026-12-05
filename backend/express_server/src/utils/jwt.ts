import jwt, { type JwtPayload } from 'jsonwebtoken';

import { env } from '../config/env.js';
import { HttpError } from './http-error.js';

const issuer = 'kaskita-api';
const audience = 'kaskita-client';

export class JwtService {
    generateToken(userId: number): string {
        return jwt.sign(
            {},
            env.jwtSecret,
            {
                algorithm: 'HS256',
                audience,
                expiresIn: env.jwtExpiresIn,
                issuer,
                subject: String(userId)
            }
        );
    }

    verifyToken(token: string): number {
        let payload: string | JwtPayload;
        try {
            payload = jwt.verify(token, env.jwtSecret, {
                algorithms: ['HS256'],
                audience,
                issuer
            });
        } catch (error) {
            if (error instanceof jwt.JsonWebTokenError) {
                throw new HttpError(401, 'The token is invalid or has expired.');
            }

            throw error;
        }

        if (typeof payload === 'string' || !payload.sub || !/^[1-9]\d*$/.test(payload.sub)) {
            throw new HttpError(401, 'Invalid token.');
        }

        const userId = Number(payload.sub);
        if (!Number.isSafeInteger(userId)) {
            throw new HttpError(401, 'Invalid token.');
        }

        return userId;
    }
}

export const jwtService = new JwtService();
