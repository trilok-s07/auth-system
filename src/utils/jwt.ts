// utils/jwt.ts
import jwt from 'jsonwebtoken';
import { ENV } from '../config/env'
import { authConfig } from "../config/auth.config";

export interface AccessTokenPayload {
    sub: string; // userId
    role: string;
    // role: { type: String, enum: ['user', 'admin'], default: 'user' };
    type: "access";
}

export interface RefreshTokenPayload {
    sub: string; // userId
    sid: string; // sessionId
    type: "refresh";
}

export function signAccessToken(payload: Omit<AccessTokenPayload, 'type'>) {
    return jwt.sign({ ...payload, type: "access" }, authConfig.accessTokenSecret as jwt.Secret, {
        expiresIn: authConfig.accessTokenTtl,
    });
}

export function signRefreshToken(payload: Omit<RefreshTokenPayload, 'type'>) {
    return jwt.sign({ ...payload, type: "refresh" }, authConfig.refreshTokenSecret as jwt.Secret, {
        expiresIn: authConfig.refreshTokenTtl,
    })
}

export function verifyAccessToken(token: string): AccessTokenPayload {
    const decoded = jwt.verify(token, authConfig.accessTokenSecret as jwt.Secret) as AccessTokenPayload;
    if (decoded.type !== "access") throw new Error("Invalid token type");
    return decoded;
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
    const decoded = jwt.verify(token, authConfig.refreshTokenSecret as jwt.Secret) as RefreshTokenPayload;
    if (decoded.type !== "refresh") throw new Error("Invalid token type");
    return decoded;
}
