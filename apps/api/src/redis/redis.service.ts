import {
  HttpStatus,
  Injectable,
  type OnApplicationShutdown,
  type OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, type RedisClientType } from 'redis';
import { ApiException } from '../shared/errors/api.exception.js';
import type { Env } from '../config/env.validation.js';

/** Redis giữ phiên và bộ đếm, mất đi thì người dùng đăng nhập lại, không mất dữ liệu nghiệp vụ. */
@Injectable()
export class RedisService implements OnModuleInit, OnApplicationShutdown {
  readonly client: RedisClientType;

  constructor(config: ConfigService<Env, true>) {
    this.client = createClient({
      url: config.get('REDIS_URL', { infer: true }),
      socket: { connectTimeout: 2_000, reconnectStrategy: 1_000 },
      // Lệnh gặp lỗi kết nối thì báo ngay, không xếp hàng chờ vô hạn.
      disableOfflineQueue: true,
    });
    // Không có listener thì lỗi kết nối làm sập tiến trình.
    this.client.on('error', () => undefined);
  }

  /** Chờ lần kết nối đầu. Redis chưa sẵn sàng thì vẫn khởi động, client tự nối lại ở nền. */
  async onModuleInit(): Promise<void> {
    await this.client.connect().catch(() => undefined);
  }

  /** Chạy lệnh Redis. Redis không dùng được thì trả 503, không để lộ thành lỗi 500. */
  async run<T>(command: (client: RedisClientType) => Promise<T>): Promise<T> {
    try {
      return await command(this.client);
    } catch (cause) {
      throw new ApiException(
        HttpStatus.SERVICE_UNAVAILABLE,
        'DEPENDENCY_UNAVAILABLE',
        undefined,
        { cause },
      );
    }
  }

  async onApplicationShutdown(): Promise<void> {
    if (this.client.isOpen) await this.client.close();
  }
}
