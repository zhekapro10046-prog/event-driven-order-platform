import { IsEmail, IsString, MinLength } from 'class-validator';

export class AuthDto {
  @IsEmail()
  email!: string;
  @IsString()
  @MinLength(7)
  password!: string;
}
