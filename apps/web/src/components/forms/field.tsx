import type { InputHTMLAttributes } from 'react'

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  name: string
  error?: string
}

/** Ô nhập có nhãn và lỗi gắn với aria-describedby */
export function Field({ label, name, error, ...input }: FieldProps) {
  const errorId = error ? name + '-error' : undefined
  return (
    <label className="field">
      <span>{label}</span>
      <input
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={errorId}
        {...input}
      />
      {error && (
        <small id={errorId} className="field-error">
          {error}
        </small>
      )}
    </label>
  )
}

export function FormMessage({ message, ok }: { message?: string; ok?: boolean }) {
  if (!message) return null
  return (
    <p role={ok ? 'status' : 'alert'} className={ok ? 'form-ok' : 'form-error'}>
      {message}
    </p>
  )
}
