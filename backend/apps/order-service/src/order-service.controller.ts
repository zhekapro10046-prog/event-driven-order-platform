import { Body, Controller, Get, Post, Headers, Param } from '@nestjs/common';
import { CreateOrderDto } from './dto/order.dto';
import { OrderServiceService } from './order-service.service';
import { EventPattern, Payload } from '@nestjs/microservices';

@Controller()
export class OrderServiceController {
  constructor(private readonly orderServiceService: OrderServiceService) {}

  @Post('orders')
  async createOrder(
    @Body() dto: CreateOrderDto,
    @Headers('x-user-id') userId: string,
    @Headers('x-trace-id') traceId: string,
  ) {
    return this.orderServiceService.createOrder(userId, dto, traceId);
  }

  @Get('/orders/user/:userId')
  getUserOrders(@Param('userId') userId: string) {
    return this.orderServiceService.getOrdersByUserId(userId);
  }

  @Get('orders')
  getOrders() {
    return this.orderServiceService.getOrders();
  }
  @EventPattern('payment.succeeded')
  async handlePaymentSucceeded(@Payload() data: { orderId: string }) {
    console.log(`Оплата прошла, подтверждаем заказ ${data.orderId}`);
    const order = await this.orderServiceService.updateOrderStatus(
      data.orderId,
      'CONFIRMED',
    );
    this.orderServiceService.sendOrderNotification(
      order.userId,
      'CONFIRMED',
      order.id,
    );
  }
  @EventPattern('payment.failed')
  async handlePaymentFailed(
    @Payload() data: { orderId: string; reason: string },
  ) {
    console.log(
      `Оплата не прошла ${data.reason}, отменяем заказ ${data.orderId}`,
    );
    const order = await this.orderServiceService.updateOrderStatus(
      data.orderId,
      'CANCELLED',
    );
    this.orderServiceService.sendOrderNotification(
      order.userId,
      'CANCELLED',
      order.id,
    );
  }

  @EventPattern('inventory.failed')
  async handleInventoryFailed(
    @Payload() data: { orderId: string; reason: string },
  ) {
    console.log(`Ошибка склада ${data.reason}, отменяем заказ ${data.orderId}`);
    await this.orderServiceService.updateOrderStatus(data.orderId, 'CANCELLED');
  }
}
