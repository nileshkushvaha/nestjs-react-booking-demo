import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common'
import { SessionGuard, UserId } from '../auth/session.guard.js'
import { isDuplicate, PrismaService } from '../prisma.service.js'
import { CreateBookingDto, DayDto } from './bookings.dto.js'
import { isBookable, isOpen, slotsForDay } from './slots.js'

const bookingFields = { id: true, startsAt: true, note: true } as const

@Controller()
@UseGuards(SessionGuard)
export class BookingsController {
  constructor(private readonly prisma: PrismaService) {}

  /** The slots of one day. It says that a time is taken, never by whom. */
  @Get('slots')
  async slots(@Query() { date }: DayDto, @UserId() userId: number) {
    const slots = slotsForDay(date)
    const bookings = await this.prisma.booking.findMany({
      where: { startsAt: { in: slots } },
      select: { startsAt: true, userId: true },
    })
    const owners = new Map(bookings.map((booking) => [booking.startsAt.getTime(), booking.userId]))
    return slots.map((startsAt) => {
      const owner = owners.get(startsAt.getTime())
      const status = owner === userId ? 'mine' : owner || !isOpen(startsAt) ? 'unavailable' : 'free'
      return { startsAt, status }
    })
  }

  @Get('bookings')
  mine(@UserId() userId: number) {
    return this.prisma.booking.findMany({
      where: { userId, startsAt: { gt: new Date() } },
      orderBy: { startsAt: 'asc' },
      select: bookingFields,
    })
  }

  @Post('bookings')
  async create(@Body() dto: CreateBookingDto, @UserId() userId: number) {
    const startsAt = new Date(dto.startsAt)
    if (!isBookable(startsAt)) throw new BadRequestException('This time cannot be booked')
    // No "is it free?" query first: two people could both get a yes. The unique column decides.
    try {
      return await this.prisma.booking.create({
        data: { startsAt, note: dto.note, userId },
        select: bookingFields,
      })
    } catch (error) {
      if (isDuplicate(error)) throw new ConflictException('Someone just booked this time. Please choose another.')
      throw error
    }
  }

  @Delete('bookings/:id')
  @HttpCode(204)
  async cancel(@Param('id', ParseIntPipe) id: number, @UserId() userId: number) {
    // The owner is part of the query, so another person's booking looks like a missing one.
    const { count } = await this.prisma.booking.deleteMany({
      where: { id, userId, startsAt: { gt: new Date() } },
    })
    if (count === 0) throw new NotFoundException('Booking not found')
  }
}
