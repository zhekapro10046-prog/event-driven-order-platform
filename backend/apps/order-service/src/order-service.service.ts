import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';
import { ClientProxy } from '@nestjs/microservices';
import { CreateOrderDto } from './dto/order.dto';
import { Queue } from 'bullmq';
import { InjectQueue } from '@nestjs/bullmq';
@Injectable()
export class OrderServiceService {
  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue('order-timeout-queue') private timeoutQueue: Queue,
    @Inject('PAYMENT_CLIENT') private rabbitClient: ClientProxy,
  ) {}

  async createOrder(userId: string, dto: CreateOrderDto, traceId: string) {
    const result = await this.prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          userId,
          totalPrice: dto.totalPrice,
        },
      });
      await tx.outbox.create({
        data: {
          event: 'order.created',
          payload: {
            orderId: order.id,
            productId: dto.productId,
            quantity: dto.quantity,
            totalPrice: dto.totalPrice,
            traceId,
          },
        },
      });
      return order;
    });
    await this.timeoutQueue.add(
      'check-timeout',
      { orderId: result.id },
      { delay: 60000 },
    );
    return result;
  }

  getOrders() {
    return this.prisma.order.findMany();
  }
  updateOrderStatus(orderId: string, status: 'CONFIRMED' | 'CANCELLED') {
    return this.prisma.order.update({
      where: {
        id: orderId,
      },
      data: {
        status,
      },
    });
  }
  getOrdersByUserId(userId: string) {
    return this.prisma.order.findMany({
      where: { userId },
    });
  }
  sendOrderNotification(userId: string, status: string, orderId: string) {
    this.rabbitClient.emit('order.notification', {
      userId,
      status,
      orderId,
    });
  }
}
