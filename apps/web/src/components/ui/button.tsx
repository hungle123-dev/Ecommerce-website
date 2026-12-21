import type { ComponentProps } from 'react';

export function Button({
  type = 'button',
  className = '',
  ...props
}: ComponentProps<'button'>) {
  return (
    <button
      type={type}
      className={`h-11 rounded-full bg-neutral-950 px-6 font-medium text-white hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      {...props}
    />
  );
}
