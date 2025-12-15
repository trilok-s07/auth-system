// repositories/session.repository.ts
// import { SessionModel } from '../models/session.model';
import SessionModel from '../models/session.model';
import mongoose from "mongoose";

export const SessionRepository = {

    // update this later
    prepareSession() {
        // 1. Generate the Session ID in memory
        const sessionId = new mongoose.Types.ObjectId().toString();
        return sessionId;
    },

    createSession(
        data: {
            userId: string;
            refreshTokenHash: string;
            userAgent?: string;
            ip?: string;
        }) {
        return SessionModel.create(data);
    },

    findById(id: string) {
        return SessionModel.findById(id);
    },

    findValidById(id: string) {
        return SessionModel.findOne({ _id: id, isValid: true });
    },

    // FOR LOGOUT: Find a specific session by the hash of the token provided
    async findByHash(hashedToken: string) {
        return SessionModel.findOne({ refreshTokenHash: hashedToken, isValid: true });
    },

    // we need to fix type here
    invalidateById<T>(id: T) {
        return SessionModel.updateOne({ _id: id }, { $set: { isValid: false } });
    },

    invalidateAllForUser(userId: string) {
        return SessionModel.updateMany({ userId }, { $set: { isValid: false } });
    },

    updateTokenHash(id: string, newHash: string) {
        return SessionModel.updateOne(
            { _id: id },
            { $set: { refreshTokenHash: newHash, lastUsed: new Date() } }
        );
    },

    listValidSessionsForUser(userId: string) {
        return SessionModel.find({ userId, isValid: true }).sort({ updatedAt: -1 }).lean();
    },

    // Atomic rotation: Find session AND update hash ONLY IF the old hash matches
    replaceRefreshTokenHash(sessionId: string, oldHash: string, newHash: string) {
        return SessionModel.updateOne(
            { _id: sessionId, refreshTokenHash: oldHash, isValid: true }, // criteria
            { $set: { refreshTokenHash: newHash, lastUsed: new Date() } }
        );
    },
    // atomicUpdateRefreshTokenHash(sessionId: string, oldHash: string, newHash: string) {
    //     return SessionModel.findOneAndUpdate(
    //         { _id: sessionId, refreshTokenHash: oldHash, isValid: true }, // criteria
    //         { $set: { refreshTokenHash: newHash, lastUsed: new Date() } },
    //     );
    // },
};