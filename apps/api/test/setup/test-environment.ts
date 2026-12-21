import { inject } from 'vitest';

/** Trỏ ứng dụng vào PostgreSQL, Redis và Mailpit tạm. Gọi trước khi import AppModule. */
export function useTestInfrastructure(): void {
  vi.stubEnv('DATABASE_URL', inject('databaseUrl'));
  vi.stubEnv('REDIS_URL', inject('redisUrl'));
  vi.stubEnv('SMTP_URL', inject('smtpUrl'));
  vi.stubEnv('WEB_ORIGIN', WEB_ORIGIN);
}

export const WEB_ORIGIN = 'http://localhost:3000';

interface MailMessage {
  To: { Address: string }[];
  Snippet: string;
  ID: string;
}

/** Đọc email đã gửi tới một địa chỉ từ Mailpit, trả bản mới nhất. */
export async function readMailTo(address: string): Promise<{ text: string }> {
  const api = inject('mailApiUrl');
  await expect
    .poll(async () => (await list(api, address)).length, { timeout: 5_000 })
    .toBeGreaterThan(0);
  const [latest] = await list(api, address);
  const res = await fetch(`${api}/api/v1/message/${latest!.ID}`);
  return { text: ((await res.json()) as { Text: string }).Text };
}

async function list(api: string, address: string): Promise<MailMessage[]> {
  const res = await fetch(
    `${api}/api/v1/search?query=${encodeURIComponent(`to:${address}`)}`,
  );
  return ((await res.json()) as { messages: MailMessage[] }).messages;
}

export async function mailCountTo(address: string): Promise<number> {
  return (await list(inject('mailApiUrl'), address)).length;
}
