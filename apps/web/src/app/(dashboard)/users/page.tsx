import { getUsers } from '@/features/users/api/get-users'
import { UserListView } from '@/features/users/views/user-list-view'

export const dynamic = 'force-dynamic'
export default async function UsersPage() {
  const users = await getUsers()
  return <UserListView users={users} />
}
