import { validateEnv } from './env.validation.js';

describe('validateEnv', () => {
  it('dùng giá trị mặc định khi không khai báo', () => {
    expect(validateEnv({})).toEqual({ NODE_ENV: 'development', PORT: 3001 });
  });

  it('chuyển PORT từ chuỗi sang số', () => {
    expect(validateEnv({ PORT: '4000' }).PORT).toBe(4000);
  });

  it('báo tên biến sai mà không in giá trị', () => {
    expect(() => validateEnv({ PORT: 'gia-tri-bi-mat' })).toThrow(
      /^Biến môi trường không hợp lệ: PORT$/,
    );
  });
});
