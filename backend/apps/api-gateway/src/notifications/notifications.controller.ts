import { Controller } from '@nestjs/common';
import { NotificationsGateway } from './notifications.gateway';
import { EventPattern, Payload } from '@nestjs/microservices';

@Controller()
export class NotificationsController {
  constructor(private notificationGateway: NotificationsGateway) {}
  @EventPattern('order.notification')
  handleOrderNotification(
    @Payload() data: { userId: string; orderId: string; status: string },
  ) {
    this.notificationGateway.sendNotificationToUser(
      data.userId,
      data.status,
      data.orderId,
    );
  }
}
