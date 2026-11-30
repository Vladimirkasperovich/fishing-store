import { Injectable, UnauthorizedException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import { TokenService } from "../token/token.service.js";
import { REFRESH_TOKEN_TTL_MS } from "../token/constants/token.constants.js";
import { Prisma } from "../generated/prisma/client.js";
import { randomUUID } from "node:crypto";
import { hash, verify } from "argon2";
import type {
  PreparedSession,
  PreparedSessionData,
} from "./types/prepare-session-response.types.js";
import { TokenPair } from "./types/token-pair.types.js";

@Injectable()
export class SessionService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly tokenService: TokenService,
  ) {}

  async create(
    userId: string,
    sessionData: PreparedSessionData,
    tx?: Prisma.TransactionClient,
  ): Promise<void> {
    const { sessionId, expiresAt, refreshTokenHash } = sessionData;
    const client = tx ?? this.prismaService;
    await client.session.create({
      data: {
        id: sessionId,
        userId,
        expiresAt,
        refreshTokenHash,
      },
    });
  }

  async rotateRefreshToken(oldRefreshToken: string): Promise<TokenPair> {
    const { sid, sub } = await this.tokenService.verifyRefreshToken(oldRefreshToken);
    const session = await this.prismaService.session.findUnique({
      where: { id: sid, userId: sub },
    });

    if (!session || !(await verify(session.refreshTokenHash, oldRefreshToken))) {
      throw new UnauthorizedException("Сессия недействительна");
    }

    const { sessionData, tokens } = await this.prepare(sub);

    const result = await this.prismaService.session.updateMany({
      where: {
        id: sid,
        userId: sub,
        refreshTokenHash: session.refreshTokenHash,
        expiresAt: { gt: new Date() },
      },
      data: {
        id: sessionData.sessionId,
        refreshTokenHash: sessionData.refreshTokenHash,
        expiresAt: sessionData.expiresAt,
      },
    });

    if (result.count !== 1) {
      throw new UnauthorizedException("Сессия недействительна или истекла");
    }
    return tokens;
  }

  async logout(oldRefreshToken: string): Promise<void> {
    const { sid, sub } = await this.tokenService.verifyRefreshToken(oldRefreshToken);
    const session = await this.prismaService.session.findUnique({
      where: { id: sid, userId: sub },
    });

    if (!session || !(await verify(session.refreshTokenHash, oldRefreshToken))) {
      throw new UnauthorizedException("Сессия недействительна");
    }

    if (session.expiresAt <= new Date()) {
      throw new UnauthorizedException("Срок действия сессии истёк");
    }

    const result = await this.prismaService.session.deleteMany({
      where: {
        id: session.id,
        userId: session.userId,
        refreshTokenHash: session.refreshTokenHash,
        expiresAt: { gt: new Date() },
      },
    });

    if (result.count !== 1) {
      throw new UnauthorizedException("Сессия недействительна или истекла");
    }
  }
  async prepare(userId: string): Promise<PreparedSession> {
    const sessionId = randomUUID();
    const accessToken = await this.tokenService.generateAccessToken(userId);
    const refreshToken = await this.tokenService.generateRefreshToken(userId, sessionId);
    const refreshTokenHash = await hash(refreshToken);
    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);

    return {
      sessionData: {
        sessionId,
        refreshTokenHash,
        expiresAt,
      },
      tokens: {
        accessToken,
        refreshToken,
      },
    };
  }
}
