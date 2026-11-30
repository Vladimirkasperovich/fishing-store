import { TokenPair } from "./token-pair.types.js";

export interface PreparedSessionData {
  sessionId: string;
  refreshTokenHash: string;
  expiresAt: Date;
}

export interface PreparedSession {
  tokens: TokenPair;
  sessionData: PreparedSessionData;
}
