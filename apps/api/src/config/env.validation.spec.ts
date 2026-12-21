import { validateEnv } from './env.validation.js';

const DATABASE_URL = 'postgresql://user:pass@localhost:5432/db';
const REQUIRED = {
  DATABASE_URL,
  REDIS_URL: 'redis://localhost:6379',
  SMTP_URL: 'smtp://localhost:1025',
};

describe('validateEnv', () => {
  it('dùng giá trị mặc định khi không khai báo', () => {
    expect(validateEnv(REQUIRED)).toEqual({
      ...REQUIRED,
      PORT: 3001,
      LOG_FORMAT: 'text',
      API_DOCS: false,
      MAIL_FROM: 'StrideShop <no-reply@strideshop.local>',
      WEB_ORIGIN: 'http://localhost:3000',
      COOKIE_SECURE: false,
    });
  });

  it('chuyển PORT từ chuỗi sang số', () => {
    expect(validateEnv({ ...REQUIRED, PORT: '4000' }).PORT).toBe(4000);
  });

  it('báo tên biến sai mà không in giá trị', () => {
    expect(() => validateEnv({ ...REQUIRED, PORT: 'gia-tri-bi-mat' })).toThrow(
      /^Biến môi trường không hợp lệ: PORT$/,
    );
  });

  it.each([undefined, 'gia-tri-bi-mat', 'mysql://localhost/db'])(
    'từ chối DATABASE_URL %s',
    (value) => {
      expect(() => validateEnv({ ...REQUIRED, DATABASE_URL: value })).toThrow(
        /^Biến môi trường không hợp lệ: DATABASE_URL$/,
      );
    },
  );

  it.each(['REDIS_URL', 'SMTP_URL'])('từ chối khi thiếu %s', (name) => {
    expect(() => validateEnv({ ...REQUIRED, [name]: undefined })).toThrow(
      `Biến môi trường không hợp lệ: ${name}`,
    );
  });
});
