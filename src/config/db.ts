import mongoose from "mongoose";
import { ENV } from "./env";

const connectDB = async () => {
    try {
        const conn = await mongoose.connect(ENV.MONGO_URI as string, {
            dbName: ENV.DB_NAME || "myapp",
        });
        console.log(`✅ MongoDB connected: ${conn.connection.host}`);
    } catch (err) {
        console.error("❌ MongoDB connection error:", err);
        throw err;
    }
};

export default connectDB;