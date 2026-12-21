import { Injectable } from '@nestjs/common';
import { hash, verify } from '@node-rs/argon2';
import type { PasswordHasherPort } from '../../application/port/driven/password-hasher.port.js';

@Injectable()
export class PasswordArgon2Adapter implements PasswordHasherPort {
  /** Băm một mật khẩu giả để lúc tính toán, email không tồn tại cũng tốn thời gian như email có thật. */
  private readonly decoy = hash('decoy-password');

  hash(password: string): Promise<string> {
    return hash(password);
  }

  /** Luôn tốn một lần băm, kể cả khi không có tài khoản, để không lộ email nào tồn tại qua thời gian trả lời. */
  async verify(password: string, storedHash?: string): Promise<boolean> {
    if (!storedHash) {
      await verify(await this.decoy, password).catch(() => false);
      return false;
    }
    return verify(storedHash, password).catch(() => false);
  }
}
