import type { AdminColorway } from '@repo/api-client'
import { COLOR_FAMILIES } from '@repo/shared'

import { Field } from '@/components/forms/field'
import { SelectField } from '@/components/forms/select-field'
import type { FormState } from '@/lib/api/problem'

import { FAMILY_LABELS } from '../labels'

export function ColorwayFields({
  colorway,
  state,
}: {
  colorway?: AdminColorway
  state: FormState
}) {
  const value = (key: string, fallback?: string | number | null) =>
    state.values?.[key] ?? (fallback === null || fallback === undefined ? '' : String(fallback))
  return (
    <>
      <Field
        label="Tên màu"
        name="colorName"
        defaultValue={value('colorName', colorway?.colorName)}
        error={state.fields?.colorName}
      />
      <SelectField
        label="Nhóm màu"
        name="colorFamily"
        defaultValue={value('colorFamily', colorway?.colorFamily)}
        error={state.fields?.colorFamily}
        options={[
          ...(colorway ? [] : [{ value: '', label: '(Chọn)' }]),
          ...COLOR_FAMILIES.map((family) => ({ value: family, label: FAMILY_LABELS[family] })),
        ]}
      />
      <Field
        label="Slug (URL)"
        name="slug"
        defaultValue={value('slug', colorway?.slug)}
        error={state.fields?.slug}
      />
      <Field
        label="Giá bán (đồng)"
        name="priceVnd"
        inputMode="numeric"
        defaultValue={value('priceVnd', colorway?.priceVnd)}
        error={state.fields?.priceVnd}
      />
      <Field
        label="Giá gạch (đồng, để trống nếu không có)"
        name="compareAtVnd"
        inputMode="numeric"
        defaultValue={value('compareAtVnd', colorway?.compareAtVnd)}
        error={state.fields?.compareAtVnd}
      />
    </>
  )
}
