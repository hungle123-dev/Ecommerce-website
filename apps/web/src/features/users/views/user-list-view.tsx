'use client'
import type { User } from '@repo/api-client'
import { USER_ROLES } from '@repo/shared'
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  SlidersHorizontal,
} from 'lucide-react'
import { useEffect, useState } from 'react'

import { type DialogState, UserDialog } from '../components/user-dialog'
import { UserTable } from '../components/user-table'
import { pageSize, roles, statuses } from '../constants'

function normalize(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd').trim()
}
export function UserListView({ users }: { users: User[] }) {
  const [query, setQuery] = useState('')
  const [role, setRole] = useState('')
  const [status, setStatus] = useState(0)
  const [requestedPage, setPage] = useState(1)
  const [dialog, setDialog] = useState<DialogState | null>(null)
  const [message, setMessage] = useState('')
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(''), 3000)
    return () => clearTimeout(timer)
  }, [message])
  const counts = [
    users.length,
    users.filter((user) => user.active).length,
    users.filter((user) => !user.active).length,
  ]
  const keyword = normalize(query)
  const filtered = users.filter(
    (user) =>
      (!role || user.role === role) &&
      (!status || user.active === (status === 1)) &&
      normalize(user.name + ' ' + user.email).includes(keyword),
  )
  const total = filtered.length
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const page = Math.min(pages, requestedPage)
  const start = (page - 1) * pageSize
  function done(text: string) {
    if (dialog?.mode === 'create') {
      setRole('')
      setStatus(0)
      setQuery('')
      setPage(1)
    }
    setMessage(text)
    setDialog(null)
  }
  return (
    <>
      <div className="heading flex items-center justify-between gap-4">
        <div>
          <h1>Thành viên</h1>
          <p>Quản lý thông tin, vai trò và trạng thái của các thành viên.</p>
        </div>
        <button className="primary" onClick={() => setDialog({ mode: 'create' })}>
          <Plus size={19} />
          Thêm thành viên
        </button>
      </div>
      <div className="panel">
        <div className="toolbar">
          <div className="tabs">
            {statuses.map((text, i) => (
              <button
                key={text}
                aria-pressed={status === i}
                onClick={() => {
                  setStatus(i)
                  setPage(1)
                }}
              >
                {text}
                <span>{counts[i]}</span>
              </button>
            ))}
          </div>
          <div className="tools">
            <label className="search">
              <Search size={17} />
              <input
                type="search"
                aria-label="Tìm thành viên"
                placeholder="Tìm theo tên hoặc email"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setPage(1)
                }}
              />
            </label>
            <label className="filter">
              <SlidersHorizontal size={16} />
              <select
                aria-label="Lọc vai trò"
                value={role}
                onChange={(e) => {
                  setRole(e.target.value)
                  setPage(1)
                }}
              >
                <option value="">Mọi vai trò</option>
                {USER_ROLES.map((key) => (
                  <option key={key} value={key}>
                    {roles[key]}
                  </option>
                ))}
              </select>
              <ChevronDown size={15} />
            </label>
          </div>
        </div>
        <UserTable users={filtered.slice(start, start + pageSize)} open={setDialog} />
        <div className="pager flex items-center justify-between">
          <span>
            {total ? start + 1 : 0}–{Math.min(start + pageSize, total)} trên {total} thành viên
          </span>
          <div className="flex items-center gap-2">
            <button
              className="icon"
              aria-label="Trang trước"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            >
              <ChevronLeft size={17} />
            </button>
            <span>
              {page} / {pages}
            </span>
            <button
              className="icon"
              aria-label="Trang sau"
              disabled={page === pages}
              onClick={() => setPage(page + 1)}
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      </div>
      {dialog && <UserDialog state={dialog} close={() => setDialog(null)} done={done} />}
      {message && (
        <div className="toast" role="status">
          <CheckCircle2 size={18} />
          {message}
        </div>
      )}
    </>
  )
}
