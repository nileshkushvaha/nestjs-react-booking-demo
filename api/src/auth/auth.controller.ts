import {
  Body,
  ConflictException,
  Controller,
  Get,
  HttpCode,
  Post,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { Throttle } from '@nestjs/throttler'
import type { CookieOptions, Response } from 'express'
import { isDuplicate, PrismaService } from '../prisma.service.js'
import { LoginDto, RegisterDto } from './auth.dto.js'
import { hashPassword, verifyPassword } from './password.js'
import { SESSION_COOKIE, SessionGuard, UserId } from './session.guard.js'

export const SESSION_DAYS = 7

// httpOnly: scripts cannot read it. sameSite: other sites cannot send it with a POST or DELETE.
const cookieOptions = (): CookieOptions => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/api',
})

const publicFields = { id: true, name: true, email: true } as const
const tenPerMinute = { default: { limit: 10, ttl: 60_000 } }

@Controller('auth')
export class AuthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService
  ) {}

  @Post('register')
  @Throttle(tenPerMinute)
  async register(@Body() { email, name, password }: RegisterDto, @Res({ passthrough: true }) res: Response) {
    const passwordHash = await hashPassword(password)
    try {
      const user = await this.prisma.user.create({ data: { email, name, passwordHash }, select: publicFields })
      await this.startSession(res, user.id)
      return user
    } catch (error) {
      if (isDuplicate(error)) throw new ConflictException('This email already has an account')
      throw error
    }
  }

  @Post('login')
  @HttpCode(200)
  @Throttle(tenPerMinute)
  async login(@Body() { email, password }: LoginDto, @Res({ passthrough: true }) res: Response) {
    const user = await this.prisma.user.findUnique({ where: { email } })
    const valid = await verifyPassword(password, user?.passwordHash)
    if (!user || !valid) throw new UnauthorizedException('Wrong email or password')
    await this.startSession(res, user.id)
    return { id: user.id, name: user.name, email: user.email }
  }

  @Post('logout')
  @HttpCode(204)
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie(SESSION_COOKIE, cookieOptions())
  }

  @Get('me')
  @UseGuards(SessionGuard)
  async me(@UserId() id: number) {
    const user = await this.prisma.user.findUnique({ where: { id }, select: publicFields })
    if (!user) throw new UnauthorizedException('Please sign in')
    return user
  }

  private async startSession(res: Response, userId: number) {
    const token = await this.jwt.signAsync({ sub: userId })
    res.cookie(SESSION_COOKIE, token, { ...cookieOptions(), maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000 })
  }
}
