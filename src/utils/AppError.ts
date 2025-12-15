export class AppError extends Error {
    statusCode: number;
    // isOperational: boolean
        constructor(message: string, statusCode: number) {
            super(message);
            this.statusCode = statusCode;
            Error.captureStackTrace(this, this.constructor);
            
            // this.isOperational = true;
            // (Error as any).captureStackTrace(this, this.constructor);
    
            // opt 2
            // Object.setPrototypeOf(this, new.target.prototype); // ensure correct prototype chain
    
            // opt 1
            // Cast Error to any to bypass TS type checking
            // if ((Error as any).captureStackTrace) {
            //     (Error as any).captureStackTrace(this, this.constructor);
            // }
    
        }
    
}