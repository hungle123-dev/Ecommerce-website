'use client'

import type { AdminCategory, AdminProduct } from '@repo/api-client'
import { useActionState, useState, useTransition } from 'react'

import { Field, FormMessage } from '@/components/forms/field'
import { SelectField } from '@/components/forms/select-field'
import type { FormState } from '@/lib/api/problem'

import { changeProductStatus, updateProduct } from '../api/product-actions'
import { GENDER_LABELS, STATUS_LABELS } from '../labels'

export function ProductForm({
  product,
  categories,
}: {
  product: AdminProduct
  categories: AdminCategory[]
}) {
  const [state, action, pending] = useActionState(updateProduct, {} as FormState)
  const [statusState, setStatusState] = useState<FormState>({})
  const [busy, startTransition] = useTransition()
  const archived = product.status === 'ARCHIVED'
  const change = (kind: 'unpublish' | 'archive') =>
    startTransition(async () =>
      setStatusState(await changeProductStatus(product.id, product.version, kind)),
    )
  return (
    <form action={action} className="panel form-grid" noValidate>
      <h2>
        Thông tin chung <span className="badge">{STATUS_LABELS[product.status]}</span>
      </h2>
      <FormMessage message={state.message ?? statusState.message} ok={state.ok ?? statusState.ok} />
      <input type="hidden" name="id" value={product.id} />
      <input type="hidden" name="version" value={product.version} />
      <Field
        label="Tên sản phẩm"
        name="name"
        defaultValue={product.name}
        error={state.fields?.name}
        disabled={archived}
      />
      <label className="field">
        <span>Mô tả</span>
        <textarea
          name="description"
          rows={4}
          defaultValue={product.description}
          disabled={archived}
        />
      </label>
      <SelectField
        label="Giới tính"
        name="gender"
        defaultValue={product.gender}
        options={Object.entries(GENDER_LABELS).map(([value, label]) => ({ value, label }))}
      />
      <SelectField
        label="Danh mục"
        name="categoryId"
        defaultValue={product.categoryId}
        options={[
          { value: '', label: '(Chưa chọn)' },
          ...categories.map((c) => ({ value: c.id, label: '— '.repeat(c.depth) + c.name })),
        ]}
      />
      <div className="row-actions">
        <button className="primary" disabled={pending || archived}>
          Lưu sản phẩm
        </button>
        {product.status === 'PUBLISHED' && (
          <button
            type="button"
            className="outline-btn"
            disabled={busy}
            onClick={() => change('unpublish')}
          >
            Gỡ khỏi cửa hàng
          </button>
        )}
        {!archived && (
          <button
            type="button"
            className="danger"
            disabled={busy}
            onClick={() => change('archive')}
          >
            Ngừng kinh doanh
          </button>
        )}
      </div>
    </form>
  )
}
