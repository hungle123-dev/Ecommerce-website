import { validateEnv } from './env.validation.js';

const DATABASE_URL = 'postgresql://user:pass@localhost:5432/db';

describe('validateEnv', () => {
  it('dùng giá trị mặc định khi không khai báo', () => {
    expect(validateEnv({ DATABASE_URL })).toEqual({
      PORT: 3001,
      LOG_FORMAT: 'text',
      API_DOCS: false,
      DATABASE_URL,
    });
  });

  it('chuyển PORT từ chuỗi sang số', () => {
    expect(validateEnv({ DATABASE_URL, PORT: '4000' }).PORT).toBe(4000);
  });

  it('báo tên biến sai mà không in giá trị', () => {
    expect(() => validateEnv({ DATABASE_URL, PORT: 'gia-tri-bi-mat' })).toThrow(
      /^Biến môi trường không hợp lệ: PORT$/,
    );
  });

  it.each([undefined, 'gia-tri-bi-mat', 'mysql://localhost/db'])(
    'từ chối DATABASE_URL %s',
    (value) => {
      expect(() => validateEnv({ DATABASE_URL: value })).toThrow(
        /^Biến môi trường không hợp lệ: DATABASE_URL$/,
      );
    },
  );
});
