// services/auth.service.ts
import { UserRepository } from "../repositories/user.repository";
import { ApiError } from '../utils/ApiError';
import { AppError } from '../utils/AppError';
import { hashPassword, verifyPassword } from '../utils/password';
import { SessionRepository } from '../repositories/session.repository';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt';
import { hashToken } from '../utils/hash';
import mongoose from "mongoose";

export default class AuthService {
    constructor(private userRepo: typeof UserRepository, private sessionRepo: typeof SessionRepository) { }

    async register(input: { email: string; password: string; name?: string; }) {

        const existing = await this.userRepo.findByEmail(input.email);
        if (existing) throw new AppError("Email already in use", 409);

        const passwordHash = await hashPassword(input.password);

        const user = await this.userRepo.createUser({
            email: input.email,
            passwordHash,
            name: input.name,
        });

        return {
            id: user.id,
            email: user.email,
            name: user.name,
        }
    }

    async login(input: {
        email: string;
        password: string;
        userAgent?: string;
        ip?: string;
    }) {
        const user = await this.userRepo.findByEmail(input.email);
        if (!user) throw new AppError("Invalid credentials", 401);

        const isValid = await verifyPassword(input.password, user.passwordHash);
        if (!isValid) throw new AppError('Invalid credentials', 401)

        // Generate the Session ID *before* saving
        const sessionId = this.sessionRepo.prepareSession();

        // Sign the tokens immediately 
        const accessToken = signAccessToken({ sub: user._id.toString(), role: user.role });
        const refreshToken = signRefreshToken({
            sub: user._id.toString(),
            sid: sessionId,
        })

        // Hash the token
        const refreshTokenHash = hashToken(refreshToken);

        const session = await this.sessionRepo.createSession({
            userId: user._id.toString(),
            refreshTokenHash: refreshTokenHash,
            userAgent: input.userAgent,
            ip: input.ip,
        })

        // returned explicit sessionId 
        return {
            user: {
                id: user._id.toString(),
                email: user.email,
                name: user.name,
                role: user.role,
            },
            accessToken,
            refreshToken,
            sessionId: sessionId, // explicitly generated id
            // sessionId: session._id.toString(),
        };
    }

    /*
    *   3. Race Conditions in Refresh (The Advanced Spar)
    *   The Scenario: Frontend makes two parallel requests (e.g., loading dashboard and profile components simultaneously). 
    *   Both fail with 401. Both trigger a Refresh Token call simultaneously.
    *   
    *   Your Code:
    *   
    *   Req A reads session -> Valid.
    *   
    *   Req B reads session -> Valid.
    *   
    *   Req A rotates token -> Updates DB hash.
    *   
    *   Req B tries to rotate -> Hash Mismatch! -> Nukes User Session.
    *   
    *   The Result: User gets logged out randomly because of fast internet.
    *   
    *   The Solution (Atomic Updates): Instead of find then update, use a specialized Repo method 
    *   like findAndRotate that uses database locking or atomic operators (like MongoDB's findOneAndUpdate).
    *   
    *   We can tackle this in Phase 2, but be aware that your current logic will cause "random" logouts in high-concurrency frontends.
    */

    // ATOMIC REFRESH (Solves Race Conditions + Reuse Detection)
    async refresh(
        input: {
            refreshToken: string;
            userAgent?: string;
            ip?: string;
        }) {
        const payload = verifyRefreshToken(input.refreshToken);
        const sessionId = payload.sid;
        const userId = payload.sub;
        const incomingHash = hashToken(input.refreshToken);

        // 1. Try to rotate ATOMICALLY
        // If the DB hash matches 'incomingHash', it updates to 'newHash'.
        // If it doesn't match (or session invalid), it returns null.

        const newRefreshToken = signRefreshToken({
            sub: userId,
            sid: sessionId,
        });
        const newHash = hashToken(newRefreshToken);

        // replaceRefreshTokenHash
        // atomicUpdateRefreshTokenHash

        // Lookup session:
        const session = await this.sessionRepo.replaceRefreshTokenHash(
            sessionId,
            incomingHash,
            newHash
        );

        if (!session) {
            // REUSE DETECTION: token valid (signature ok) but session missing/invalid
            // -> someone tried to reuse or steal token
            // Strategy: revoke all sessions for user

            // Atomic update failed. Two possibilities:
            // A) Session is invalid/expired
            // B) REUSE DETECTED (Hash in DB != Incoming Hash)

            const existingSession = await this.sessionRepo.findById(sessionId);
            if (existingSession && existingSession.isValid) {
                // The session exists and is valid, but the hash didn't match. 
                // This implies THEFT. Nuke everything.
                await this.sessionRepo.invalidateAllForUser(userId);
                throw new AppError("Refresh token reuse detected. Security alert.", 401);
            }

            throw new AppError("Session expired or invalid", 401);
        }

        // At this point token is legit; rotate tokens
        const user = await this.userRepo.findById(userId);
        if (!user) {
            await this.sessionRepo.invalidateById(sessionId);
            throw new AppError("User not found", 401);
        }

        const newAccessToken = signAccessToken({ sub: user._id.toString(), role: user.role });

        return {
            accessToken: newAccessToken,
            refreshToken: newRefreshToken,
            user: {
                id: user._id.toString,
                email: user.email,
                name: user.name,
                role: user.role,
            },
        };
    }

    async logout(input: {
        sessionId?: string;
        userId: string;
        refreshToken?: string;
    }) {
        // STRATEGY 1: Logout by Session ID (Explicit Request)
        if (input.sessionId) {
            console.log("sessionId from logout fn", input.sessionId);
            // Format check
            if (!mongoose.Types.ObjectId.isValid(input.sessionId)) {
                throw new AppError("Invalid session ID format", 400);
            }

            const session = await this.sessionRepo.findById(input.sessionId);

            if (!session) {
                throw new AppError("Session not found", 404);
            }
            
            if (!session.isValid) {
                throw new AppError("Session is already logged out", 409);
            }

            if (session.userId && session.userId.toString() !== input.userId) {
                throw new AppError("You are not authorized to manipulate this session", 403)
            }

            await this.sessionRepo.invalidateById(input.sessionId);
            return;
        } else {
            console.log("no 'input.sessionId' provided !!!")
        }

        // STRATEGY 2: Logout by Refresh Token (Cookie - The Standard Way)
        if (input.refreshToken) {
            // look up by hash
            console.log("refreshToken from logout fn", input.refreshToken);
            const hashedToken = hashToken(input.refreshToken);
            const session = await this.sessionRepo.findByHash(hashedToken);
            if (session) {
                // Optimization: If the session is already invalid, we don't need to write to DB
                if (!session.isValid) return;

                await this.sessionRepo.invalidateById(session._id.toString());
                // await this.sessionRepo.invalidateById(input.sessionId);
                return;
            }
        } else {
            console.log("no refresh token provided 'input.refreshToken' !!!")
        }

        // fallback: invalidate all sessions for user 
        // this will logout from all devices
        // await this.sessionRepo.invalidateAllForUser(input.userId);

        // STRATEGY 3: Fallback (No inputs provided)
        // If we reach here, the user hit /logout but sent NO ID and NO Cookie.
        // We can throw an error, OR just say "OK". 
        // DO NOT "Nuke All" here - that is too dangerous for a simple mistake.
        throw new AppError("No session or token provided for logout", 400);
    }

    async getSessions(userId: string) {
        return this.sessionRepo.listValidSessionsForUser(userId);
    }

    async revokeSession(userId: string, sessionId: string) {
        const session = await this.sessionRepo.findById(sessionId);
        const sessionUid = session!.userId!.toString(); // session is possible null -> will resolve it later
        if (!session || sessionUid !== userId) {
            throw new AppError("Session not found", 404);
        }
        await this.sessionRepo.invalidateById(sessionId);
    }
}
