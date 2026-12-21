export const MAX_ADDRESSES = 10;

export const hasReachedLimit = (count: number) => count >= MAX_ADDRESSES;

/** Địa chỉ đầu tiên tự làm mặc định, các địa chỉ sau chỉ khi được yêu cầu. */
export const becomesDefault = (existingCount: number, requested?: boolean) =>
  existingCount === 0 || requested === true;
