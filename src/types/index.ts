//  types.ts
import { Request, Response, NextFunction } from "express";

export interface AuthUser {
    id: string;                 // from JWT payload.sub
    role: string;     // from JWT payload.role
    // role: { type: String, enum: ['user', 'admin'], default: 'user' };
}

// Generic async controller type
export type AsyncController<TReq extends Request = Request> = (
    req: TReq,
    res: Response,
    next: NextFunction
) => void;

// Request that is guaranteed to have `user`
export interface AuthenticatedRequest extends Request {
    user: AuthUser;
};