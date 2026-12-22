'use client'

import { useActionState } from 'react'

import { FormMessage } from '@/components/forms/field'
import type { FormState } from '@/lib/api/problem'

import { addColorway } from '../api/product-actions'
import { ColorwayFields } from './colorway-fields'

export function ColorwayCreateForm({ productId }: { productId: string }) {
  const [state, action, pending] = useActionState(addColorway, {} as FormState)
  return (
    <form action={action} className="panel form-grid" noValidate key={state.ok ? 'reset' : 'form'}>
      <h2>Thêm màu</h2>
      <FormMessage message={state.message} ok={state.ok} />
      <input type="hidden" name="productId" value={productId} />
      <ColorwayFields state={state} />
      <button className="primary" disabled={pending}>
        Thêm màu
      </button>
    </form>
  )
}
