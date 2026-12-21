import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import type { Env } from '../../../../../config/env.validation.js';
import type { AuthUser } from '../../../../../shared/auth/auth-user.js';
import { CurrentUser } from '../../../../../shared/http/decorators/current-user.decorator.js';
import { Public } from '../../../../../shared/http/decorators/public.decorator.js';
import {
  loginSchema,
  registerSchema,
  resendVerificationSchema,
  sessionUserSchema,
  verifyEmailSchema,
} from '../../../application/dto/auth.dto.js';
import type {
  LoginInput,
  RegisterInput,
  SessionUser,
} from '../../../application/dto/auth.dto.js';
import { AUTH_USE_CASE } from '../../../application/port/driving/auth.use-case.js';
import type { AuthUseCase } from '../../../application/port/driving/auth.use-case.js';
import { SESSION_TTL_SECONDS } from '../../../domain/model/session/session.js';
import { SESSION_COOKIE } from '../session-cookie.js';

@Controller('auth')
export class AuthController {
  private readonly secureCookie: boolean;

  constructor(
    @Inject(AUTH_USE_CASE) private readonly auth: AuthUseCase,
    config: ConfigService<Env, true>,
  ) {
    this.secureCookie = config.get('COOKIE_SECURE', { infer: true });
  }

  @Public()
  @Post('register')
  @HttpCode(HttpStatus.ACCEPTED)
  async register(
    @Body({ schema: registerSchema }) body: RegisterInput,
    @Req() req: Request,
  ): Promise<void> {
    await this.auth.register(body, req.ip ?? 'unknown');
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ standardSchema: sessionUserSchema })
  async login(
    @Body({ schema: loginSchema }) body: LoginInput,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<SessionUser> {
    const { token, user } = await this.auth.login(body, req.ip ?? 'unknown');
    res.cookie(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: this.secureCookie,
      path: '/',
      maxAge: SESSION_TTL_SECONDS * 1000,
    });
    return user;
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    await this.auth.logout(
      (req.cookies as Record<string, string>)[SESSION_COOKIE],
    );
    res.clearCookie(SESSION_COOKIE, { path: '/' });
  }

  @Get('me')
  @ApiOkResponse({ standardSchema: sessionUserSchema })
  me(@CurrentUser() user: AuthUser): Promise<SessionUser> {
    return this.auth.me(user.id);
  }

  @Public()
  @Post('verify-email')
  @HttpCode(HttpStatus.NO_CONTENT)
  async verifyEmail(
    @Body({ schema: verifyEmailSchema }) body: { token: string },
  ): Promise<void> {
    await this.auth.verifyEmail(body.token);
  }

  @Public()
  @Post('verify-email/resend')
  @HttpCode(HttpStatus.ACCEPTED)
  async resend(
    @Body({ schema: resendVerificationSchema }) body: { email: string },
    @Req() req: Request,
  ): Promise<void> {
    await this.auth.resendVerification(body.email, req.ip ?? 'unknown');
  }
}
