import { Module } from '@nestjs/common'
import { APP_GUARD } from '@nestjs/core'
import { JwtModule } from '@nestjs/jwt'
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler'
import { AuthController, SESSION_DAYS } from './auth/auth.controller.js'
import { BookingsController } from './bookings/bookings.controller.js'
import { PrismaService } from './prisma.service.js'

@Module({
  imports: [
    ThrottlerModule.forRoot([{ limit: 120, ttl: 60_000 }]),
    JwtModule.registerAsync({
      useFactory: () => {
        const secret = process.env.JWT_SECRET ?? ''
        if (secret.length < 32) throw new Error('JWT_SECRET must have at least 32 characters')
        return {
          secret,
          signOptions: { algorithm: 'HS256', expiresIn: `${SESSION_DAYS}d` },
          verifyOptions: { algorithms: ['HS256'] },
        }
      },
    }),
  ],
  controllers: [AuthController, BookingsController],
  providers: [PrismaService, { provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
