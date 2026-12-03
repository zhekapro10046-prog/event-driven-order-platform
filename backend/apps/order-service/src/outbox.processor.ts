import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';
import { ClientProxy } from '@nestjs/microservices';
import { Cron, CronExpression } from '@nestjs/schedule';

@Injectable()
export class OutboxProcessor {
  constructor(
    private prisma: PrismaService,
    @Inject('PAYMENT_CLIENT') private rabbitclient: ClientProxy,
  ) {}

  @Cron(CronExpression.EVERY_5_SECONDS)
  async processOutboxMessages() {
    const pendingMessages = await this.prisma.outbox.findMany({
      where: {
        status: 'PENDING',
      },
      take: 10,
      orderBy: {
        createdAt: 'asc',
      },
    });
    if (pendingMessages.length === 0) return;
    for (const message of pendingMessages) {
      try {
        const payload = message.payload as object;
        this.rabbitclient.emit(message.event, payload);
        await this.prisma.outbox.update({
          where: {
            id: message.id,
          },
          data: {
            status: 'PROCESSED',
          },
        });
      } catch (error) {
        await this.prisma.outbox.update({
          where: {
            id: message.id,
          },
          data: {
            status: 'FAILED',
          },
        });
        console.log(error);
      }
    }
  }
}
