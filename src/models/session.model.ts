// models/session.model.ts
import { Schema, model } from 'mongoose';

const sessionSchema = new Schema(
    {
        userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
        refreshTokenHash: { type: String, required: true },
        userAgent: { type: String },
        ip: { type: String },
        isValid: { type: Boolean, default: true },
        deviceName: String,
    },
    { timestamps: true }
);

// TTL index for auto-expiry:
sessionSchema.index(
    { updatedAt: 1 },
    { expireAfterSeconds: 60 * 60 * 24 * 30 } // 30 days validity
);

const SessionModel = model('Session', sessionSchema);
export default SessionModel;
/* 
* Important:
* We store hash of refresh token, not raw value, for security.
*/