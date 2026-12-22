import { Injectable } from '@nestjs/common'

import { ApiException } from '../../common/errors/api-exception'
import { ERROR_CODES } from '../../common/errors/error-codes'
import { Prisma } from '../../generated/prisma/client'
import { CreateUserDto } from './dto/create-user.dto'
import { UsersRepository } from './users.repository'

const EMAIL_ALREADY_USED = 'EMAIL_ALREADY_USED'
const userNotFound = () =>
  new ApiException(404, ERROR_CODES.NOT_FOUND, 'Không tìm thấy thành viên.')

@Injectable()
export class UsersService {
  constructor(private readonly users: UsersRepository) {}
  list() {
    return this.users.list()
  }
  async find(id: string) {
    const user = await this.users.find(id)
    if (!user) throw userNotFound()
    return user
  }
  create(input: CreateUserDto) {
    return this.write(() => this.users.create(input))
  }
  replace(id: string, input: CreateUserDto) {
    return this.write(() => this.users.replace(id, input))
  }
  async remove(id: string) {
    await this.write(() => this.users.remove(id))
  }
  private async write<T>(operation: () => Promise<T>) {
    try {
      return await operation()
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002')
          throw new ApiException(409, EMAIL_ALREADY_USED, 'Email đã được sử dụng.')
        if (error.code === 'P2025') throw userNotFound()
      }
      throw error
    }
  }
}
