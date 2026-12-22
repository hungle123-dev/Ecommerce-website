import { ConflictException, Injectable, NotFoundException } from '@nestjs/common'

import { Prisma } from '../../generated/prisma/client'
import { CreateUserDto } from './dto/create-user.dto'
import { UsersRepository } from './users.repository'

@Injectable()
export class UsersService {
  constructor(private readonly users: UsersRepository) {}
  list() {
    return this.users.list()
  }
  async find(id: string) {
    const user = await this.users.find(id)
    if (!user) throw new NotFoundException('Không tìm thấy thành viên')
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
        if (error.code === 'P2002') throw new ConflictException('Email đã được sử dụng')
        if (error.code === 'P2025') throw new NotFoundException('Không tìm thấy thành viên')
      }
      throw error
    }
  }
}
