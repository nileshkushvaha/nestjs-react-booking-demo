import { Transform } from 'class-transformer'
import { IsISO8601, IsOptional, IsString, Matches, MaxLength } from 'class-validator'

export class DayDto {
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must look like 2026-12-21' })
  @IsISO8601({ strict: true }, { message: 'date must be a real date' })
  date: string
}

export class CreateBookingDto {
  @IsISO8601({ strict: true }, { message: 'startsAt must be a date and time' })
  startsAt: string

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() || undefined : value))
  @IsOptional()
  @IsString()
  @MaxLength(300, { message: 'The note can be 300 characters at most' })
  note?: string
}
