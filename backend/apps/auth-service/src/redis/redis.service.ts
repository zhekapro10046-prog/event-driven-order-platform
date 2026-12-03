import {
  Injectable,
  OnModuleDestroy,
  OnModuleInit,
  Logger,
} from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client!: Redis;

  onModuleInit() {
    this.client = new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: Number(process.env.REDIS_PORT) || 6379,
    });

    this.logger.log(' Подключение к Redis успешно установлено');
  }

  onModuleDestroy() {
    this.client.disconnect();
  }

  // Атомарная проверка на дубликаты
  async setIfNotExists(
    key: string,
    value: string,
    ttlSeconds: number = 86400,
  ): Promise<boolean> {
    // Команда SET key value EX ttl NX вернет 'OK', только если ключа еще не было
    const result = await this.client.set(key, value, 'EX', ttlSeconds, 'NX');
    return result === 'OK';
  }
}
