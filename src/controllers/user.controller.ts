/*
* this is auth.controller.ts 
* another version
*/ 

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

export default class AuthControllerNew {
  private authService: AuthService;

  constructor() {
    this.authService = new AuthService(UserRepository, SessionRepository);
  }

  register: AsyncController = asyncHandler(async (req: Request, res: Response) => {
    const { email, password, name } = req.body;
    if (!email || !password) throw new AppError("Email and password required", 400);
    const user = await this.authService.register({ email, password, name });
    return successResponse(res, "User registered successfully", user, 201);
  });

  login: AsyncController = asyncHandler(async (req: Request, res: Response) => {
    const { email, password } = req.body;
    if (!email || !password) throw new AppError("Email and password required", 400);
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

  refresh: AsyncController = asyncHandler(async (req: Request, res: Response) => {
    const refreshToken = req.cookies.refreshToken;
    if (!refreshToken) throw new AppError("Refresh token missing", 401);

    const userAgent = req.headers["user-agent"];
    const userIp = req.ip;

    const { user, accessToken, refreshToken: newRefreshToken } =
      await this.authService.refresh({
        refreshToken,
        userAgent,
        ip: userIp,
      });

    setAuthCookies(res, accessToken, newRefreshToken);
    return successResponse(res, "Token refreshed successfully", { user, accessToken }, 200);
  });

  // ----- below handlers NEED req.user → use AuthenticatedRequest -----

  logout: AsyncController<AuthenticatedRequest> =
    asyncHandler<AuthenticatedRequest>(async (req, res) => {
      const refreshToken = req.cookies.refreshToken;
      const sessionId = req.body.sessionId; // optional

      await this.authService.logout({
        userId: req.user.id,
        sessionId,
        refreshToken,
      });

      clearAuthCookies(res);
      return successResponse(res, 'logout successful', {}, 200);
    });

  me: AsyncController<AuthenticatedRequest> =
    asyncHandler<AuthenticatedRequest>(async (req, res) => {
      return successResponse(res, 'successful req at "/me" endpoint', { user: req.user }, 200);
    });

  sessions: AsyncController<AuthenticatedRequest> =
    asyncHandler<AuthenticatedRequest>(async (req, res) => {
      const sessions = await this.authService.getSessions(req.user.id);
      return successResponse(
        res,
        'successful req for getSessions at "/sessions" ',
        { sessions },
        200
      );
    });

  revokeSession: AsyncController<AuthenticatedRequest> =
    asyncHandler<AuthenticatedRequest>(async (req, res) => {
      const { sessionId } = req.params;
      await this.authService.revokeSession(req.user.id, sessionId);
      return successResponse(res, "session revoked");
    });
}
