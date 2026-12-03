import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ClientProxy } from '@nestjs/microservices';
import { RedisService } from '../redis/redis.service';

@Injectable()
export class BalanceService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject('ORDERS_CLIENT') private rabbitClient: ClientProxy,
    private readonly redisService: RedisService,
  ) {}

  async processPayment(data: {
    orderId: string;
    userId: string;
    totalPrice: number;
    productId: string;
    quantity: number;
  }) {
    const key = `processed_order_payment:${data.orderId}`;
    const isFirstTime = await this.redisService.setIfNotExists(
      key,
      'PROCESSED',
    );
    if (!isFirstTime) return;

    const user = await this.prisma.user.findUnique({
      where: {
        id: data.userId,
      },
    });
    if (!user || user.balance < data.totalPrice) {
      console.log(`Ошибка платежа для заказа ${data.orderId}`);
      this.rabbitClient.emit('payment.failed', {
        orderId: data.orderId,
        productId: data.productId,
        quantity: data.quantity,
        reason: 'INSUFFICIENT_FUNDS',
      });
      return;
    }

    await this.prisma.user.update({
      where: {
        id: data.userId,
      },
      data: {
        balance: user.balance - data.totalPrice,
      },
    });
    console.log(`Платеж для заказа ${data.orderId} успешно проведен!`);
    this.rabbitClient.emit('payment.succeeded', {
      orderId: data.orderId,
    });
  }
  async decreaseBalance(userId: string, amount: number) {
    const user = await this.prisma.user.findUnique({
      where: {
        id: userId,
      },
    });
    if (!user) throw new NotFoundException(`Пользователь с таким id не найден`);

    const balanceUpdate = user.balance - amount;

    const updatedUser = await this.prisma.user.update({
      where: {
        id: userId,
      },
      data: {
        balance: balanceUpdate,
      },
    });
    console.log(
      `Баланс пользователя ${updatedUser.email} обновлен. Новый баланс: ${updatedUser.balance}`,
    );
    return updatedUser;
  }
}
