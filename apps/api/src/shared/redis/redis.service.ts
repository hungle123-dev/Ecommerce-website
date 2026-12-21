import { HttpStatus, Injectable } from '@nestjs/common';
import type { OnApplicationShutdown, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient } from 'redis';
import type { RedisClientType } from 'redis';
import { ApiException } from '../http/errors/api.exception.js';
import type { Env } from '../../config/env.validation.js';

const INITIAL_CONNECT_WAIT_MS = 1_000;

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
    // connect() không bao giờ báo lỗi khi còn tự nối lại, nên phải tự đặt hạn chờ.
    let timer: NodeJS.Timeout | undefined;
    const timeout = new Promise<void>((resolve) => {
      timer = setTimeout(resolve, INITIAL_CONNECT_WAIT_MS);
    });
    await Promise.race([this.client.connect().catch(() => undefined), timeout]);
    clearTimeout(timer);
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
