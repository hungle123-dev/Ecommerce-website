'use client'

import type { AdminColorway } from '@repo/api-client'
import { useActionState, useState, useTransition } from 'react'

import { Field, FormMessage } from '@/components/forms/field'
import { SelectField } from '@/components/forms/select-field'
import type { FormState } from '@/lib/api/problem'

import { addSku, setSkuActive, updateColorway } from '../api/product-actions'
import { formatVnd, STATUS_LABELS } from '../labels'
import { ColorwayFields } from './colorway-fields'

export function ColorwayCard({
  productId,
  colorway,
}: {
  productId: string
  colorway: AdminColorway
}) {
  const [state, action, pending] = useActionState(updateColorway, {} as FormState)
  const [skuState, skuAction, skuPending] = useActionState(addSku, {} as FormState)
  const [rowState, setRowState] = useState<FormState>({})
  const [busy, startTransition] = useTransition()
  const archived = colorway.status === 'ARCHIVED'
  return (
    <section className="panel form-grid" aria-label={'Màu ' + colorway.colorName}>
      <h2>
        {colorway.colorName} · {formatVnd(colorway.priceVnd)}{' '}
        <span className="badge">{STATUS_LABELS[colorway.status]}</span>
      </h2>
      <details>
        <summary>Sửa màu và giá</summary>
        <form action={action} className="form-grid" noValidate>
          <FormMessage message={state.message} ok={state.ok} />
          <input type="hidden" name="id" value={colorway.id} />
          <input type="hidden" name="productId" value={productId} />
          <input type="hidden" name="version" value={colorway.version} />
          <ColorwayFields colorway={colorway} state={state} />
          {colorway.status !== 'PUBLISHED' && (
            <SelectField
              label="Trạng thái"
              name="status"
              defaultValue={colorway.status}
              options={['DRAFT', 'HIDDEN', 'ARCHIVED'].map((value) => ({
                value,
                label: STATUS_LABELS[value],
              }))}
            />
          )}
          <button className="primary" disabled={pending || archived}>
            Lưu màu
          </button>
        </form>
      </details>
      <h3>SKU</h3>
      <FormMessage message={rowState.message} ok={rowState.ok} />
      {colorway.skus.length === 0 ? (
        <p className="nav-note">Chưa có SKU.</p>
      ) : (
        <ul className="address-list">
          {colorway.skus.map((sku) => (
            <li key={sku.id} aria-label={'SKU ' + sku.code}>
              <span>
                <code>{sku.code}</code> · cỡ {sku.sizeCode}
                {!sku.active && <span className="badge">Ngừng bán</span>}
              </span>
              <button
                className="outline-btn"
                disabled={busy}
                onClick={() =>
                  startTransition(async () =>
                    setRowState(await setSkuActive(productId, sku.id, !sku.active)),
                  )
                }
              >
                {sku.active ? 'Ngừng bán' : 'Mở bán lại'}
              </button>
            </li>
          ))}
        </ul>
      )}
      {!archived && (
        <form
          action={skuAction}
          className="form-grid sku-form"
          noValidate
          key={skuState.ok ? 'reset' : 'form'}
        >
          <FormMessage message={skuState.message} ok={skuState.ok} />
          <input type="hidden" name="colorwayId" value={colorway.id} />
          <input type="hidden" name="productId" value={productId} />
          <Field
            label="Mã SKU"
            name="code"
            defaultValue={skuState.values?.code}
            error={skuState.fields?.code}
          />
          <Field
            label="Cỡ"
            name="sizeCode"
            defaultValue={skuState.values?.sizeCode}
            error={skuState.fields?.sizeCode}
          />
          <Field
            label="Thứ tự cỡ"
            name="sizeSort"
            inputMode="numeric"
            defaultValue={skuState.values?.sizeSort ?? String(colorway.skus.length)}
            error={skuState.fields?.sizeSort}
          />
          <button className="outline-btn" disabled={skuPending}>
            Thêm SKU
          </button>
        </form>
      )}
    </section>
  )
}
