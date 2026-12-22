import type { User } from '@repo/api-client'
import { Pencil, Trash2, UsersRound } from 'lucide-react'

import { roles } from '../constants'
import type { DialogState } from './user-dialog'

const colors = ['lilac', 'sky', 'peach', 'mint', 'rose', 'indigo']
const dateFormat = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'Asia/Ho_Chi_Minh',
})
function Avatar({ name }: { name: string }) {
  const words = name.split(/\s+/)
  const initials = (words[0][0] + (words.length > 1 ? words.at(-1)![0] : '')).toUpperCase()
  const color = colors[Array.from(name).reduce((n, c) => n + c.charCodeAt(0), 0) % colors.length]
  return (
    <span aria-hidden className={'avatar ' + color}>
      {initials}
    </span>
  )
}
export function UserTable({ users, open }: { users: User[]; open: (state: DialogState) => void }) {
  if (!users.length)
    return (
      <div className="notice flex flex-col items-center gap-3">
        <UsersRound size={32} />
        Không tìm thấy thành viên
      </div>
    )
  return (
    <table>
      <thead>
        <tr>
          <th>Thành viên</th>
          <th>Vai trò</th>
          <th>Trạng thái</th>
          <th>Ngày tham gia</th>
          <th>Thao tác</th>
        </tr>
      </thead>
      <tbody>
        {users.map((user) => (
          <tr key={user.id}>
            <td>
              <div className="flex items-center gap-3">
                <Avatar name={user.name} />
                <div className="min-w-0">
                  <strong>{user.name}</strong>
                  <small>{user.email}</small>
                </div>
              </div>
            </td>
            <td>{roles[user.role]}</td>
            <td>
              <span className={user.active ? 'status active' : 'status'}>
                {user.active ? 'Hoạt động' : 'Tạm ngưng'}
              </span>
            </td>
            <td>{dateFormat.format(new Date(user.createdAt))}</td>
            <td>
              <div className="flex justify-end gap-1">
                <button
                  className="icon"
                  title="Chỉnh sửa"
                  aria-label={'Sửa ' + user.name}
                  onClick={() => open({ mode: 'edit', user })}
                >
                  <Pencil size={16} />
                </button>
                <button
                  className="icon remove"
                  title="Xóa"
                  aria-label={'Xóa ' + user.name}
                  onClick={() => open({ mode: 'delete', user })}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
