import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway()
export class NotificationsGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server!: Server;
  private activeUsers = new Map<string, string>();

  handleConnection(client: Socket) {
    const userId = client.handshake.query.userId as string;
    if (userId) {
      this.activeUsers.set(userId, client.id);
      console.log(`Пользователь ${userId} подключен`);
    }
  }
  handleDisconnect(client: Socket) {
    const userId = client.handshake.query.userId as string;
    if (userId) {
      this.activeUsers.delete(userId);
      console.log(`Пользователь ${userId} отключен`);
    }
  }

  sendNotificationToUser(userId: string, status: string, orderId: string) {
    const socketId = this.activeUsers.get(userId);
    if (socketId) {
      this.server.to(socketId).emit('order_update', {
        orderId,
        status,
        message:
          status === 'CONFIRMED'
            ? `Ваш заказ ${orderId} успешно оплачен`
            : `Ваш заказ ${orderId} отменен. Недостаточно средств, или товара.`,
      });
      console.log(`Сообщение успешно отправлено пользователю ${userId}`);
    }
  }
}
