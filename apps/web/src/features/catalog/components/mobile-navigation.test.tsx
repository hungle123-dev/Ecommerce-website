import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { MobileNavigation } from './mobile-navigation';

it('mở bằng nút, đóng bằng Escape', async () => {
  const user = userEvent.setup();
  render(
    <MobileNavigation
      categories={[
        { id: '1', name: 'Giày', slug: 'shoes', path: 'shoes', children: [] },
      ]}
    />,
  );
  expect(screen.queryByRole('link', { name: 'Giày' })).toBeNull();

  await user.click(screen.getByRole('button', { name: 'Menu' }));
  expect(screen.getByRole('link', { name: 'Giày' }).getAttribute('href')).toBe(
    '/c/shoes',
  );

  await user.keyboard('{Escape}');
  expect(screen.queryByRole('link', { name: 'Giày' })).toBeNull();
});
