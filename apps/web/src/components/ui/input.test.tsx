import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { Input } from '@/components/ui/input';

it('nối nhãn và lỗi với ô nhập', () => {
  render(<Input label="Email" error="Email không hợp lệ" />);

  const input = screen.getByRole('textbox', {
    name: 'Email',
    description: 'Email không hợp lệ',
  });
  expect(input.getAttribute('aria-invalid')).toBe('true');
});

it('không báo lỗi khi hợp lệ', () => {
  render(<Input label="Email" />);

  const input = screen.getByRole('textbox', { name: 'Email' });
  expect(input.getAttribute('aria-invalid')).toBe('false');
  expect(input.hasAttribute('aria-describedby')).toBe(false);
});
