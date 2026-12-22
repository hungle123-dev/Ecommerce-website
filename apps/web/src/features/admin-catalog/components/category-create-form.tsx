'use client'

import type { AdminCategory } from '@repo/api-client'
import { useActionState } from 'react'

import { Field, FormMessage } from '@/components/forms/field'
import type { FormState } from '@/lib/api/problem'

import { createCategory } from '../api/actions'
import { ParentSelect } from './parent-select'

export function CategoryCreateForm({ categories }: { categories: AdminCategory[] }) {
  const [state, action, pending] = useActionState(createCategory, {} as FormState)
  return (
    <form action={action} className="panel form-grid" noValidate key={state.ok ? 'reset' : 'form'}>
      <h2>Thêm danh mục</h2>
      <FormMessage message={state.message} ok={state.ok} />
      <Field label="Tên" name="name" defaultValue={state.values?.name} error={state.fields?.name} />
      <Field
        label="Slug"
        name="slug"
        defaultValue={state.values?.slug}
        error={state.fields?.slug}
      />
      <ParentSelect categories={categories} defaultValue={state.values?.parentId} />
      <button className="primary" disabled={pending}>
        Thêm danh mục
      </button>
    </form>
  )
}
