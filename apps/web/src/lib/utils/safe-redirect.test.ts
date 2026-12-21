import { expect, it } from 'vitest';
import { safeRedirectPath } from '@/lib/utils/safe-redirect';

it.each([
  ['/account/addresses', '/account/addresses'],
  ['/c/shoes?page=2', '/c/shoes?page=2'],
  ['//evil.example', '/'],
  ['https://evil.example', '/'],
  ['/\\evil.example', '/'],
  ['', '/'],
  [undefined, '/'],
  [['/a', '/b'], '/'],
])('%j -> %s', (input, expected) => {
  expect(safeRedirectPath(input)).toBe(expected);
});
