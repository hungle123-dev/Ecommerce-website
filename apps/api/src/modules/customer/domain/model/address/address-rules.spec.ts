import {
  becomesDefault,
  hasReachedLimit,
  MAX_ADDRESSES,
} from './address-rules.js';

describe('address rules', () => {
  it('chặn từ địa chỉ thứ mười một', () => {
    expect(hasReachedLimit(MAX_ADDRESSES - 1)).toBe(false);
    expect(hasReachedLimit(MAX_ADDRESSES)).toBe(true);
  });

  it('địa chỉ đầu tiên luôn là mặc định', () => {
    expect(becomesDefault(0)).toBe(true);
    expect(becomesDefault(0, false)).toBe(true);
  });

  it('địa chỉ sau chỉ là mặc định khi được yêu cầu', () => {
    expect(becomesDefault(2)).toBe(false);
    expect(becomesDefault(2, true)).toBe(true);
  });
});
