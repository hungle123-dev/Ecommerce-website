import { Body, Controller, Get, HttpCode, Ip, Post, Req, Res } from '@nestjs/common'
import { ApiAcceptedResponse, ApiNoContentResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger'

import { Authenticated, CurrentPrincipal } from '../../common/auth/auth.decorators'
import type { Principal } from '../../common/auth/principal'
import {
  readCookie,
  serializeSessionCookie,
  SESSION_COOKIE,
} from '../../common/auth/session-cookie'
import { ApiProblemResponses } from '../../common/errors/api-problem-response.decorator'
import type { HttpRequest, HttpResponse } from '../../common/http/http-types'
import { env } from '../../config/env'
import { AcceptedDto, AccountDto } from './dto/account.dto'
import { LoginDto } from './dto/login.dto'
import { RegisterDto } from './dto/register.dto'
import { VerifyEmailDto } from './dto/verify-email.dto'
import { IdentityService } from './identity.service'
import { LoginUseCase } from './use-cases/login.use-case'
import { RegisterUseCase } from './use-cases/register.use-case'
import { ResendVerificationUseCase } from './use-cases/resend-verification.use-case'

const ACCEPTED: AcceptedDto = {
  message: 'Nếu email hợp lệ, chúng tôi đã gửi hướng dẫn tới hộp thư của bạn.',
}

@ApiTags('Auth')
@Controller('auth')
export class IdentityController {
  constructor(
    private readonly identity: IdentityService,
    private readonly registerUseCase: RegisterUseCase,
    private readonly loginUseCase: LoginUseCase,
    private readonly resendUseCase: ResendVerificationUseCase,
  ) {}

  @Post('register')
  @HttpCode(202)
  @ApiAcceptedResponse({ type: AcceptedDto })
  @ApiProblemResponses(400, 429)
  async register(@Body() body: RegisterDto, @Ip() ip: string): Promise<AcceptedDto> {
    await this.registerUseCase.execute(body.email, body.password, ip)
    return ACCEPTED
  }

  @Post('login')
  @HttpCode(200)
  @ApiOkResponse({ type: AccountDto, description: 'Đặt cookie phiên HttpOnly' })
  @ApiProblemResponses(400, 401, 403, 429)
  async login(
    @Body() body: LoginDto,
    @Ip() ip: string,
    @Res({ passthrough: true }) response: HttpResponse,
  ): Promise<AccountDto> {
    const { token, account } = await this.loginUseCase.execute(body.email, body.password, ip)
    response.setHeader(
      'Set-Cookie',
      serializeSessionCookie(token, {
        secure: env.COOKIE_SECURE,
        maxAge: this.identity.sessionTtlSeconds,
      }),
    )
    return account
  }

  @Post('logout')
  @HttpCode(204)
  @ApiNoContentResponse({ description: 'Hủy phiên hiện tại và xóa cookie' })
  async logout(
    @Req() request: HttpRequest,
    @Res({ passthrough: true }) response: HttpResponse,
  ): Promise<void> {
    await this.identity.logout(readCookie(request.headers.cookie, SESSION_COOKIE))
    response.setHeader(
      'Set-Cookie',
      serializeSessionCookie('', { secure: env.COOKIE_SECURE, maxAge: 0 }),
    )
  }

  @Get('me')
  @Authenticated()
  @ApiOkResponse({ type: AccountDto })
  me(@CurrentPrincipal() principal: Principal): Promise<AccountDto> {
    return this.identity.me(principal.accountId)
  }

  /** Trang web đổi token bằng POST, không tiêu thụ token bằng GET */
  @Post('verify-email')
  @HttpCode(204)
  @ApiNoContentResponse()
  @ApiProblemResponses(400)
  verifyEmail(@Body() body: VerifyEmailDto): Promise<void> {
    return this.identity.verifyEmail(body.token)
  }

  @Post('verify-email/resend')
  @HttpCode(202)
  @Authenticated()
  @ApiAcceptedResponse({ type: AcceptedDto })
  @ApiProblemResponses(409, 429)
  async resend(@CurrentPrincipal() principal: Principal): Promise<AcceptedDto> {
    await this.resendUseCase.execute(principal.accountId)
    return ACCEPTED
  }
}
