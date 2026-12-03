import { Body, Controller, Post } from '@nestjs/common';
import { InventoryServiceService } from './inventory-service.service';
import { EventPattern } from '@nestjs/microservices/';

@Controller()
export class InventoryServiceController {
  constructor(
    private readonly inventoryServiceService: InventoryServiceService,
  ) {}

  @Post('products')
  createProduct(
    @Body()
    dto: {
      title: string;
      price: number;
      stock: number;
      imageUrl?: string;
    },
  ) {
    return this.inventoryServiceService.createProduct(dto);
  }

  @EventPattern('order.created')
  async handleOrderCreated(data: {
    orderId: string;
    productId: string;
    quantity: number;
    userId: string;
    totalPrice: number;
    traceId: string;
  }) {
    console.log(
      `[INVENTORY SERVICE] 📦 [Trace: ${data.traceId}] Резервируем товар для заказа ${data.orderId}...`,
    );
    await this.inventoryServiceService.reverseStock(data);
  }

  @EventPattern('payment.failed')
  async handlePaymentFailed(data: {
    orderId: string;
    productId: string;
    quantity: number;
  }) {
    await this.inventoryServiceService.rollbackStock(data);
  }
  @EventPattern('order.timeout.cancelled')
  async handleOrderTimeoutCancelled(data: {
    orderId: string;
    productId: string;
    quantity: number;
  }) {
    await this.inventoryServiceService.rollbackStock(data);
  }
}
