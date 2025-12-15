// utils/asyncHandler.ts
import { Request, Response, NextFunction, RequestHandler } from 'express';

export const asyncHandler = <
    TReq extends Request = Request,
    TRes extends Response = Response
>(
    fn: (req: TReq, res: TRes, next: NextFunction) => Promise<void | any>
): RequestHandler => {
    return (req, res, next) => {
        Promise.resolve(fn(req as TReq, res as TRes, next)).catch(err => next(err));
    };
};


export const asyncHandlerNormal = (fn: Function) => {
    return (req: Request, res: Response, next: NextFunction) => {
        // Promise.resolve(fn(req, res, next)).catch(next);
        Promise.resolve(fn(req, res, next)).catch(err => next(err));
    };
};

export const asyncHandlerTyped = <T extends RequestHandler>(fn: T): T => {
    return ((req: Request, res: Response, next: NextFunction) => {
        // Promise.resolve(fn(req, res, next)).catch(next);
        Promise.resolve(fn(req, res, next)).catch(err => next(err));
    }) as T;
};