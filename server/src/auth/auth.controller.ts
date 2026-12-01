import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from "@nestjs/common";
import { AuthService } from "./auth.service.js";
import { RegisterDto } from "./dto/register.dto.js";
import type { Response, Request } from "express";
import type { AuthResponse } from "./types/auth-response.types.js";
import { REFRESH_TOKEN_TTL_MS } from "../token/constants/token.constants.js";
import { LoginDto } from "./dto/login.dto.js";
import { seconds, Throttle } from "@nestjs/throttler";

@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("register")
  @HttpCode(HttpStatus.CREATED)
  async register(
    @Body() body: RegisterDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthResponse> {
    const { accessToken, refreshToken, user } = await this.authService.register(body);
    this.setRefreshTokenCookie(refreshToken, response);
    return {
      accessToken,
      user,
    };
  }

  @Post("login")
  @Throttle({
    default: {
      ttl: seconds(60),
      limit: 5,
    },
  })
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() body: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthResponse> {
    const { accessToken, refreshToken, user } = await this.authService.login(body);
    this.setRefreshTokenCookie(refreshToken, response);
    return {
      accessToken,
      user,
    };
  }

  @Post("refresh")
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ accessToken: string }> {
    const oldRefreshToken = request.cookies?.refresh_token;

    if (typeof oldRefreshToken !== "string" || !oldRefreshToken) {
      throw new UnauthorizedException("Refresh token не найден");
    }

    const { accessToken, refreshToken } = await this.authService.refresh(oldRefreshToken);
    this.setRefreshTokenCookie(refreshToken, response);
    return { accessToken };
  }

  @Post("logout")
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const oldRefreshToken = request.cookies?.refresh_token;

    if (typeof oldRefreshToken !== "string" || !oldRefreshToken) {
      throw new UnauthorizedException("Refresh token не найден");
    }

    await this.authService.logout(oldRefreshToken);

    response.clearCookie("refresh_token", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/auth",
    });
  }
  private setRefreshTokenCookie(refreshToken: string, response: Response): void {
    response.cookie("refresh_token", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/auth",
      maxAge: REFRESH_TOKEN_TTL_MS,
    });
  }
}
