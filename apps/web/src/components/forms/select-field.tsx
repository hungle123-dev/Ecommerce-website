interface SelectFieldProps {
  label: string
  name: string
  options: ReadonlyArray<{ value: string; label: string }>
  defaultValue?: string | null
  error?: string
}

export function SelectField({ label, name, options, defaultValue, error }: SelectFieldProps) {
  const errorId = error ? name + '-error' : undefined
  return (
    <label className="field">
      <span>{label}</span>
      {/* key: React không áp lại defaultValue của select sau khi form reset, nên dựng lại ô */}
      <select
        key={defaultValue ?? ''}
        name={name}
        defaultValue={defaultValue ?? ''}
        aria-invalid={error ? true : undefined}
        aria-describedby={errorId}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && (
        <small id={errorId} className="field-error">
          {error}
        </small>
      )}
    </label>
  )
}
