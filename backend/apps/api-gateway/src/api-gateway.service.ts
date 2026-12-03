import { HttpService } from '@nestjs/axios';
import { Injectable } from '@nestjs/common';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class ApiGatewayService {
  constructor(private readonly httpService: HttpService) {}
  async register(body: any) {
    const response = await firstValueFrom(
      this.httpService.post('http://localhost:3001/users', body),
    );
    return response.data as unknown;
  }
}
