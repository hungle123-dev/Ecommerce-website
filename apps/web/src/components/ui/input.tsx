import { useId } from 'react';
import type { ComponentProps } from 'react';

interface InputProps extends Omit<ComponentProps<'input'>, 'id' | 'className'> {
  label: string;
  error?: string;
}

/** Ô nhập kèm nhãn và lỗi, đã nối sẵn cho trình đọc màn hình. */
export function Input({ label, error, ...props }: InputProps) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className="h-11 rounded-md border border-neutral-400 px-3 aria-invalid:border-red-700"
        {...props}
      />
      {error && (
        <p id={errorId} className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
