'use client'

import type { AdminCategory } from '@repo/api-client'
import { useActionState, useState, useTransition } from 'react'

import { Field, FormMessage } from '@/components/forms/field'
import type { FormState } from '@/lib/api/problem'

import { deleteCategory, reorderCategories, updateCategory } from '../api/actions'
import { ParentSelect } from './parent-select'

interface CategoryRowProps {
  item: AdminCategory
  categories: AdminCategory[]
  siblings: AdminCategory[]
}

export function CategoryRow({ item, categories, siblings }: CategoryRowProps) {
  const [state, action, pending] = useActionState(updateCategory, {} as FormState)
  const [rowState, setRowState] = useState<FormState>({})
  const [busy, startTransition] = useTransition()
  const index = siblings.findIndex((sibling) => sibling.id === item.id)
  const move = (offset: number) => {
    const ids = siblings.map((sibling) => sibling.id)
    ;[ids[index], ids[index + offset]] = [ids[index + offset], ids[index]]
    startTransition(async () => setRowState(await reorderCategories(item.parentId, ids)))
  }
  const remove = () =>
    startTransition(async () => setRowState(await deleteCategory(item.id, item.version)))

  return (
    <li
      className="category-row"
      aria-label={'Danh mục ' + item.path}
      style={{ paddingLeft: item.depth * 24 }}
    >
      <div className="category-line">
        <strong>{item.name}</strong>
        <code>/{item.path}</code>
        {!item.visible && <span className="badge">Ẩn</span>}
        {item.visible && !item.effectiveVisible && <span className="badge">Ẩn theo cha</span>}
        <span className="nav-note">{item.productCount} sản phẩm</span>
        <span className="row-actions">
          <button
            className="outline-btn"
            aria-label="Lên"
            disabled={busy || index <= 0}
            onClick={() => move(-1)}
          >
            ↑
          </button>
          <button
            className="outline-btn"
            aria-label="Xuống"
            disabled={busy || index >= siblings.length - 1}
            onClick={() => move(1)}
          >
            ↓
          </button>
          <button className="danger" disabled={busy} onClick={remove}>
            Xóa
          </button>
        </span>
      </div>
      <FormMessage message={rowState.message} ok={rowState.ok} />
      <details>
        <summary>Sửa</summary>
        <form action={action} className="form-grid" noValidate>
          <FormMessage message={state.message} ok={state.ok} />
          <input type="hidden" name="id" value={item.id} />
          <input type="hidden" name="version" value={item.version} />
          <Field label="Tên" name="name" defaultValue={item.name} error={state.fields?.name} />
          <Field label="Slug" name="slug" defaultValue={item.slug} error={state.fields?.slug} />
          <ParentSelect categories={categories} exclude={item} defaultValue={item.parentId} />
          <label className="checkbox">
            <input type="checkbox" name="visible" defaultChecked={item.visible} /> Hiển thị
          </label>
          <button className="primary" disabled={pending}>
            Lưu
          </button>
        </form>
      </details>
    </li>
  )
}
