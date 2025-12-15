// utils/cookies.ts
import type { Response, CookieOptions } from "express";
import { authConfig } from "../config/auth.config";

const isProd = process.env.NODE_ENV === 'production';

export function setAuthCookies(res: Response, accessToken: string, refreshToken: string) {

    res.cookie(authConfig.cookieNameAccess, accessToken, {
        httpOnly: true,
        secure: isProd,
        sameSite: isProd ? "strict" : "lax", // <--- Safer for localhost dev
        maxAge: 5 * 60 * 1000, // 5 mins
        path: "/"
    });

    res.cookie(authConfig.cookieNameRefresh, refreshToken, {
        httpOnly: true,
        secure: isProd,
        sameSite: isProd ? "strict" : "lax", // <--- Safer for localhost dev
        maxAge: 1000 * 60 * 10, // 10 mins
        // maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        path: "/"
    });
};

export function clearAuthCookies(res: Response) {

    const cookieOptions: CookieOptions = {
        httpOnly: true,
        secure: isProd,
        sameSite: isProd ? "strict" : "lax" as const, // <--- Safer for localhost dev
        path: "/"
    }
    res.clearCookie(authConfig.cookieNameAccess, cookieOptions);
    res.clearCookie(authConfig.cookieNameRefresh, cookieOptions);
};