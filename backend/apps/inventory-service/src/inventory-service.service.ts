import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';
import { ClientProxy } from '@nestjs/microservices';

@Injectable()
export class InventoryServiceService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject('RMQ_CLIENT') private rabbitClient: ClientProxy,
  ) {}

  async reverseStock(data: {
    orderId: string;
    productId: string;
    quantity: number;
    userId: string;
    totalPrice: number;
  }) {
    const product = await this.prisma.product.findUnique({
      where: {
        id: data.productId,
      },
    });
    if (!product || product.stock < data.quantity) {
      console.log(`Недостаточно товара на складе для заказа ${data.orderId}`);
      this.rabbitClient.emit('inventory.failed', {
        orderId: data.orderId,
        reason: 'OUT_OF_STOCK',
      });
      return;
    }
    await this.prisma.product.update({
      where: {
        id: data.productId,
      },
      data: {
        stock: product.stock - data.quantity,
      },
    });
    console.log(
      `товар ${data.productId}, зарезервирован в количестве ${data.quantity} для заказа ${data.orderId}`,
    );
    this.rabbitClient.emit('inventory.reserved', {
      orderId: data.orderId,
      productId: data.productId,
      quantity: data.quantity,
    });
  }

  async rollbackStock(data: {
    orderId: string;
    productId: string;
    quantity: number;
  }) {
    const product = await this.prisma.product.findUnique({
      where: {
        id: data.productId,
      },
    });
    if (!product) {
      console.log(`товар ${data.productId} не найден`);
      return;
    }
    await this.prisma.product.update({
      where: {
        id: data.productId,
      },
      data: {
        stock: product.stock + data.quantity,
      },
    });
    console.log(
      `товар ${data.productId}, возвращен в количестве ${data.quantity} для заказа ${data.orderId}`,
    );
  }
  createProduct(dto: {
    title: string;
    price: number;
    stock: number;
    imageUrl?: string;
  }) {
    return this.prisma.product.create({ data: dto });
  }
}
