import {
  Controller,
  Post,
  UseGuards,
  Req,
  Body,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiGatewayService } from './api-gateway.service';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { firstValueFrom } from 'rxjs';
import { HttpService } from '@nestjs/axios';
import { Request } from 'express';
import { S3Service } from './s3.service';
import { RolesGuard } from './auth/roles.guard';
import { Roles } from './auth/roles.decorator';

@Controller()
export class ApiGatewayController {
  constructor(
    private readonly apiGatewayService: ApiGatewayService,
    private readonly httpService: HttpService,
    private readonly s3Service: S3Service,
  ) {}

  @Post('/orders')
  @UseGuards(JwtAuthGuard)
  async createOrder(
    @Req() req: AuthRequest,
    @Body() body: { totalPrice: number; productId: string; quantity: number },
  ) {
    const userId = req.user.userId;
    const traceId = req.headers['x-trace-id'] as string;
    const response = await firstValueFrom(
      this.httpService.post('http://localhost:3002/orders', body, {
        headers: {
          'X-User-Id': userId,
          'X-Trace-Id': traceId,
        },
      }),
    );
    return response.data as unknown;
  }

  @Post('/products')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @UseInterceptors(FileInterceptor('image'))
  async createProduct(
    @Req() req: AuthRequest,
    @UploadedFile() file: Express.Multer.File,
    @Body() body: { title: string; price: string; stock: string },
  ) {
    const userId = req.user.userId;
    const traceId = req.headers['x-trace-id'] as string;

    let imageUrl: string | null = null;
    if (file) {
      imageUrl = await this.s3Service.uploadFile(file);
    }

    const response = await firstValueFrom(
      this.httpService.post(
        'http://localhost:3003/products',
        {
          title: body.title,
          price: parseFloat(body.price),
          stock: parseInt(body.stock, 10),
          imageUrl,
        },
        {
          headers: {
            'X-User-Id': userId,
            'X-Trace-Id': traceId,
          },
        },
      ),
    );

    return response.data as unknown;
  }
}

interface AuthRequest extends Request {
  user: { userId: string };
}
