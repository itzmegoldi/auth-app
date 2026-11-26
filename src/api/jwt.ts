import { jwtDecode, type JwtPayload } from "jwt-decode";

export interface AccessTokenPayload extends JwtPayload {
  sub: string;
  email: string;
}

export function getDecodedAccessToken(token: string): AccessTokenPayload | null {
  try {
    return jwtDecode<AccessTokenPayload>(token);
  } catch (Error) {
    return null;
  }
}
