import { Processor, WorkerHost } from '@nestjs/bullmq';
import { PrismaService } from './prisma/prisma.service';
import { Job } from 'bullmq';
import { Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';

@Processor('order-timeout-queue')
export class OrderTimeoutProcessor extends WorkerHost {
  constructor(
    private prisma: PrismaService,
    @Inject('PAYMENT_CLIENT') private rabbitClient: ClientProxy,
  ) {
    super();
  }
  async process(job: Job<{ orderId: string }>) {
    const order = await this.prisma.order.findUnique({
      where: {
        id: job.data.orderId,
      },
    });
    if (!order || order.status !== 'PENDING') return;
    await this.prisma.order.update({
      where: {
        id: job.data.orderId,
      },
      data: {
        status: 'CANCELLED',
      },
    });
    console.log(
      `Время вышло! Заказ ${order.id} отменен, возврат товара на склад`,
    );
    this.rabbitClient.emit('order.timeout.cancelled', { orderId: order.id });
  }
}
