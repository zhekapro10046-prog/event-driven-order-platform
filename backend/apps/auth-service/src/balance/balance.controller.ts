import { Controller } from '@nestjs/common';
import { BalanceService } from './balance.service';
import { EventPattern, Payload } from '@nestjs/microservices';

@Controller('balance')
export class BalanceController {
  constructor(private readonly balanceService: BalanceService) {}

  @EventPattern('inventory.reserved')
  async handleOrderCreated(
    @Payload()
    data: {
      orderId: string;
      userId: string;
      totalPrice: number;
      quantity: number;
      productId: string;
    },
  ) {
    if (data.totalPrice === 999) {
      throw new Error('Критический сбой БД!');
    }
    await this.balanceService.processPayment(data);
  }
}
