import { Injectable } from '@nestjs/common'

import { PrismaService } from '../../infrastructure/database/prisma.service'
import { CreateUserDto } from './dto/create-user.dto'

const fields = {
  id: true,
  name: true,
  email: true,
  active: true,
  role: true,
  createdAt: true,
} as const
@Injectable()
export class UsersRepository {
  constructor(private readonly db: PrismaService) {}
  list() {
    return this.db.user.findMany({
      select: fields,
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    })
  }
  find(id: string) {
    return this.db.user.findUnique({ where: { id }, select: fields })
  }
  create(data: CreateUserDto) {
    return this.db.user.create({ data, select: fields })
  }
  replace(id: string, data: CreateUserDto) {
    return this.db.user.update({ where: { id }, data, select: fields })
  }
  remove(id: string) {
    return this.db.user.delete({ where: { id }, select: { id: true } })
  }
}
