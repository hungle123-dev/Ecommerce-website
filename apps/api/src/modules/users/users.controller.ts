import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
} from '@nestjs/common'
import {
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger'

import { CreateUserDto } from './dto/create-user.dto'
import { UserResponseDto } from './dto/user-response.dto'
import { UsersService } from './users.service'

@ApiTags('Users')
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}
  @Get()
  @ApiOkResponse({ type: [UserResponseDto] })
  list() {
    return this.users.list()
  }

  @Get(':id')
  @ApiOkResponse({ type: UserResponseDto })
  @ApiNotFoundResponse()
  find(@Param('id', ParseUUIDPipe) id: string) {
    return this.users.find(id)
  }

  @Post()
  @ApiCreatedResponse({ type: UserResponseDto })
  @ApiConflictResponse()
  create(@Body() input: CreateUserDto) {
    return this.users.create(input)
  }

  @Put(':id')
  @ApiOkResponse({ type: UserResponseDto })
  @ApiConflictResponse()
  @ApiNotFoundResponse()
  replace(@Param('id', ParseUUIDPipe) id: string, @Body() input: CreateUserDto) {
    return this.users.replace(id, input)
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.users.remove(id)
  }
}
