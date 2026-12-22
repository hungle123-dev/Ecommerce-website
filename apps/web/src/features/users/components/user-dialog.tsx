'use client'
import type { User } from '@repo/api-client'
import { EMAIL_MAX_LENGTH, NAME_MAX_LENGTH, NAME_MIN_LENGTH, USER_ROLES } from '@repo/shared'
import { X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { deleteUser, saveUser } from '../api/actions'
import { roles } from '../constants'

export type DialogState =
  { mode: 'create'; user?: undefined } | { mode: 'edit' | 'delete'; user: User }

export function UserDialog({
  state,
  close,
  done,
}: {
  state: DialogState
  close: () => void
  done: (message: string) => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const { mode, user } = state
  const removing = mode === 'delete'
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      const issue = removing
        ? await deleteUser(user.id)
        : await saveUser(user?.id ?? null, new FormData(event.currentTarget))
      if (issue) setError(issue)
      else done(removing ? 'Đã xóa thành viên' : user ? 'Đã lưu thay đổi' : 'Đã thêm thành viên')
    } catch {
      setError('Không kết nối được với máy chủ. Hãy thử lại.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <dialog
      ref={ref}
      aria-labelledby="title"
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) close()
      }}
    >
      <form onSubmit={(event) => void submit(event)} className="grid gap-5">
        <div className="flex items-center justify-between">
          <h2 id="title">
            {removing ? 'Xóa thành viên?' : user ? 'Chỉnh sửa thành viên' : 'Thêm thành viên'}
          </h2>
          <button type="button" aria-label="Đóng" className="icon" disabled={busy} onClick={close}>
            <X size={19} />
          </button>
        </div>
        {removing ? (
          <p>
            Bạn sẽ xóa <strong>{user.name}</strong> khỏi danh sách. Thao tác này không thể hoàn tác.
          </p>
        ) : (
          <>
            <label>
              Họ và tên
              <input
                required
                name="name"
                placeholder="Nguyễn Văn An"
                defaultValue={user?.name}
                minLength={NAME_MIN_LENGTH}
                maxLength={NAME_MAX_LENGTH}
              />
            </label>
            <label>
              Email
              <input
                name="email"
                type="email"
                required
                placeholder="an@example.com"
                maxLength={EMAIL_MAX_LENGTH}
                defaultValue={user?.email}
              />
            </label>
            <label>
              Vai trò
              <select name="role" defaultValue={user?.role ?? 'MEMBER'}>
                {USER_ROLES.map((key) => (
                  <option value={key} key={key}>
                    {roles[key]}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="active" defaultChecked={user?.active ?? true} />
              Đang hoạt động
            </label>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="flex justify-end gap-3 mt-1">
          <button type="button" className="outline-btn" onClick={close} disabled={busy}>
            Hủy
          </button>
          <button className={removing ? 'danger' : 'primary'} disabled={busy}>
            {busy
              ? 'Đang lưu…'
              : removing
                ? 'Xác nhận xóa'
                : user
                  ? 'Lưu thay đổi'
                  : 'Thêm thành viên'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
