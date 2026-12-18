import {
  createParamDecorator,
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import type { Request } from 'express'

export const SESSION_COOKIE = 'session'

type SessionRequest = Request & { userId?: number }

/** Lets a request through only with a valid session cookie. */
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<SessionRequest>()
    try {
      const { sub } = await this.jwt.verifyAsync<{ sub: number }>(request.cookies[SESSION_COOKIE])
      request.userId = sub
      return true
    } catch {
      throw new UnauthorizedException('Please sign in')
    }
  }
}

export const UserId = createParamDecorator(
  (_: unknown, context: ExecutionContext) => context.switchToHttp().getRequest<SessionRequest>().userId
)
