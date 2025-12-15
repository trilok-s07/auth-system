import express, { type Request, Response, NextFunction, urlencoded } from "express";
// import cors from 'cors';
import cookieParser from 'cookie-parser';
import { authRouter } from './routes/auth.routes';
import { errorHandler } from './middleware/errorHandler';

const app = express();

// Middleware
// app.use(cors({
//     origin: process.env.CLIENT_URL,
//     credentials: true
// }))

app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true, limit: '16kb' }));
// app.use(express.static('public'));
app.use(cookieParser());

// Routes
app.use('/api/v1/auth', authRouter);

// Health check
app.get("/health", (req: Request, res: Response) => {
    res.json({ status: "ok" });
});

// Error handler (last middleware)
app.use(errorHandler);

export default app;