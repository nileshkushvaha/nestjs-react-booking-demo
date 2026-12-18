import { Transform } from 'class-transformer'
import { IsEmail, IsString, Length, MaxLength } from 'class-validator'

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value)
const normaliseEmail = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value

export class LoginDto {
  @Transform(normaliseEmail)
  @IsEmail({}, { message: 'Enter a valid email address' })
  @MaxLength(254)
  email: string

  // The upper limit stops very long passwords from being used to overload the server.
  @IsString()
  @Length(10, 128, { message: 'The password must be 10 to 128 characters' })
  password: string
}

export class RegisterDto extends LoginDto {
  @Transform(trim)
  @IsString()
  @Length(2, 80, { message: 'The name must be 2 to 80 characters' })
  name: string
}
