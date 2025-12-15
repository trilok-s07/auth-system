// models/user.model.ts
import mongoose from "mongoose";
// import { Schema, model } from 'mongoose';

const userSchema = new mongoose.Schema(
    {
        email: { type: String, unique: true, required: true, index: true },
        passwordHash: { type: String, required: true },
        name: { type: String },
        role: { type: String, enum: ['user', 'admin'], default: 'user' },
        isEmailVerified: { type: Boolean, default: false },
    },
    { timestamps: true }
);

// export const UserModel = model('User', userSchema);
export default mongoose.model('User', userSchema);