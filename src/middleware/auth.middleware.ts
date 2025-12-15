// middleware.auth.middleware.ts
import { asyncHandler } from '../utils/asyncHandler';
import { verifyAccessToken } from '../utils/jwt';
import { AppError } from '../utils/AppError';
import { AuthenticatedRequest } from "../types";

export const requireAuth = asyncHandler(async (req: AuthenticatedRequest, _res, next) => {
    const token =
        req.cookies.accessToken ||
        (req.headers.authorization?.startsWith("Bearer ")
            ? req.headers.authorization.split(" ")[1]
            : null);

    if (!token) throw new AppError("Not authenticated", 401);

    try {
        const payload = verifyAccessToken(token);
        req.user = { id: payload.sub, role: payload.role };
        return next();
    } catch (err) {
        throw new AppError('Invalid or expired token', 401);
    }
});