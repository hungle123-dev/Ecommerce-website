import type { AdminCategory } from '@repo/api-client'

/** Chọn cha. Bỏ chính nút và cây con của nó vì đặt vào đó sẽ tạo vòng. */
export function ParentSelect({
  categories,
  exclude,
  defaultValue,
}: {
  categories: AdminCategory[]
  exclude?: AdminCategory
  defaultValue?: string | null
}) {
  const options = categories.filter(
    (item) => !exclude || (item.id !== exclude.id && !item.path.startsWith(exclude.path + '/')),
  )
  return (
    <label className="field">
      <span>Danh mục cha</span>
      <select name="parentId" defaultValue={defaultValue ?? ''}>
        <option value="">(Gốc)</option>
        {options.map((item) => (
          <option key={item.id} value={item.id}>
            {'— '.repeat(item.depth) + item.name}
          </option>
        ))}
      </select>
    </label>
  )
}
