// controllers/auth.controller.ts
import type { Response, Request } from "express";
import AuthService from '../services/auth.service';
import { AppError } from '../utils/AppError';
import { UserRepository } from "../repositories/user.repository"
import { SessionRepository } from "../repositories/session.repository"
import { asyncHandler } from '../utils/asyncHandler';
import { AsyncController, AuthenticatedRequest } from "../types";
import { setAuthCookies, clearAuthCookies } from "../utils/cookies";
import { successResponse } from "../utils/apiResponse";

export default class AuthController {
    private authService: AuthService;

    constructor() {
        this.authService = new AuthService(UserRepository, SessionRepository);
    }

    register: AsyncController = asyncHandler(async (req: Request, res: Response) => {
        const { email, password, name } = req.body;
        if (!email || !password) throw new AppError("Email and password required", 400);
        const user = await this.authService.register({ email, password, name });
        // successResponse(res, "User registered successfully", user, 201);
        return successResponse(res, "User registered successfully", user, 201);
    });

    // /login without email & pass → destructuring error
    // "Cannot destructure property 'email' of 'req.body' as it is undefined."
    /* --- FIX ---
        login: AsyncController = asyncHandler(async (req: Request, res: Response) => {
        const { email, password } = (req.body || {}) as { email?: string; password?: string };
    
        if (!email || !password) {
            throw new AppError("Email and password required", 400);
        }
    
        const { user, accessToken, refreshToken, sessionId } =
          await this.authService.login({
            email,
            password,
            userAgent: req.headers["user-agent"],
            ip: req.ip,
          });
    
        setAuthCookies(res, accessToken, refreshToken);
    
        return successResponse(res, "Login successful", { user, sessionId }, 200);
    });
    */

    login: AsyncController = asyncHandler(async (req: Request, res: Response) => {
        const { email, password } = req.body;
        if (!email || !password) throw new AppError("Email and password required", 400);
        const { user, accessToken, refreshToken, sessionId } =
            await this.authService.login({
                email,
                password,
                userAgent: req.headers["user-agent"],
                ip: req.ip,
            })

        setAuthCookies(res, accessToken, refreshToken);
        return successResponse(res, "Login successful", { user, sessionId }, 200)
    });

    // we need to correct refresh logic controller
    refresh: AsyncController = asyncHandler(async (req: Request, res: Response) => {
        // const refreshToken = req.cookies.refreshToken;
        const refreshToken = req.body.refreshToken;
        if (!refreshToken) throw new AppError("Refresh token missing", 401);

        const userAgent = req.headers["user-agent"];
        const userIp = req.ip;

        const { user, accessToken, refreshToken: newRefreshToken } =
            await this.authService.refresh({
                refreshToken,
                userAgent,
                ip: userIp,
            });

        // Reset cookies with new tokens
        setAuthCookies(res, accessToken, newRefreshToken);

        return successResponse(res, "Token refreshed successfully", { user, accessToken }, 200)
    });

    logout: AsyncController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
        const refreshToken = req.cookies.refreshToken;
        const sessionId = req.body.sessionId; // optional
        // "no session id provided";

        await this.authService.logout({
            userId: req.user.id,
            sessionId,
            refreshToken,
        });

        clearAuthCookies(res);
        return successResponse(res, 'logout successful', {}, 200);
    });

    me: AsyncController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
        return successResponse(res, 'successful req at "/me" endpoint', { user: req.user }, 200);
    })

    sessions: AsyncController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
        const sessions = await this.authService.getSessions(req.user.id);
        return successResponse(res, 'successful req for getSessions at "/sessions" ', { sessions }, 200)
    })

    revokeSession: AsyncController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
        const { sessionId } = req.params;
        await this.authService.revokeSession(req.user.id, sessionId);
        return successResponse(res, "session revoked",);
    })
}