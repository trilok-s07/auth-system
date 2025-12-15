import { ENV } from './env';

export const authConfig = {
  accessTokenTtl: "15m" as const,
  refreshTokenTtl: "7d" as const,
  accessTokenSecret: ENV.JWT_SECRET,
  refreshTokenSecret: ENV.JWT_REFRESH_SECRET!,
  cookieNameAccess: "accessToken",
  cookieNameRefresh: "refreshToken",
}

// Explicit typing
/*
  export const authConfig: {
  accessTokenSecret: string;
  refreshTokenSecret: string;
  accessTokenTtl: StringValue;
  refreshTokenTtl: StringValue;
} = {
  accessTokenSecret: ENV.ACCESS_TOKEN_SECRET,
  refreshTokenSecret: ENV.REFRESH_TOKEN_SECRET,
  accessTokenTtl: "15m",
  refreshTokenTtl: "7d"
};
 */