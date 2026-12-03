import { Body, Controller, Get, Post } from '@nestjs/common';
import { AuthDto } from './dto/auth.dto';
import { AuthServiceService } from './auth-service.service';

@Controller()
export class AuthServiceController {
  constructor(private readonly authServiceService: AuthServiceService) {}
  @Post('login')
  login(@Body() dto: AuthDto) {
    return this.authServiceService.login(dto);
  }
  @Post('users')
  createUser(@Body() dto: AuthDto) {
    return this.authServiceService.createUser(dto);
  }

  @Get('users')
  getUsers() {
    return this.authServiceService.getUsers();
  }
}
