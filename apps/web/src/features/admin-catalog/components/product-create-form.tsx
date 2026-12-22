'use client'

import type { AdminCategory } from '@repo/api-client'
import { useActionState } from 'react'

import { Field, FormMessage } from '@/components/forms/field'
import { SelectField } from '@/components/forms/select-field'
import type { FormState } from '@/lib/api/problem'

import { createProduct } from '../api/product-actions'

export function ProductCreateForm({ categories }: { categories: AdminCategory[] }) {
  const [state, action, pending] = useActionState(createProduct, {} as FormState)
  return (
    <form action={action} className="panel form-grid" noValidate>
      <h2>Thêm sản phẩm</h2>
      <FormMessage message={state.message} ok={state.ok} />
      <Field
        label="Tên sản phẩm"
        name="name"
        defaultValue={state.values?.name}
        error={state.fields?.name}
      />
      <SelectField
        label="Danh mục"
        name="categoryId"
        defaultValue={state.values?.categoryId}
        options={[
          { value: '', label: '(Chưa chọn)' },
          ...categories.map((c) => ({ value: c.id, label: '— '.repeat(c.depth) + c.name })),
        ]}
      />
      <button className="primary" disabled={pending}>
        Tạo bản nháp
      </button>
    </form>
  )
}
