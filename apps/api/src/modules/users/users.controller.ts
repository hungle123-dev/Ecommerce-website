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
import { ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger'

import { ApiProblemResponses } from '../../common/errors/api-problem-response.decorator'
import { CreateUserDto } from './dto/create-user.dto'
import { UserResponseDto } from './dto/user-response.dto'
import { UsersService } from './users.service'

@ApiTags('Users')
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}
  @Get()
  @ApiOkResponse({ type: [UserResponseDto] })
  @ApiProblemResponses(500)
  list() {
    return this.users.list()
  }

  @Get(':id')
  @ApiOkResponse({ type: UserResponseDto })
  @ApiProblemResponses(400, 404, 500)
  find(@Param('id', ParseUUIDPipe) id: string) {
    return this.users.find(id)
  }

  @Post()
  @ApiCreatedResponse({ type: UserResponseDto })
  @ApiProblemResponses(400, 409, 500)
  create(@Body() input: CreateUserDto) {
    return this.users.create(input)
  }

  @Put(':id')
  @ApiOkResponse({ type: UserResponseDto })
  @ApiProblemResponses(400, 404, 409, 500)
  replace(@Param('id', ParseUUIDPipe) id: string, @Body() input: CreateUserDto) {
    return this.users.replace(id, input)
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiNoContentResponse()
  @ApiProblemResponses(400, 404, 500)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.users.remove(id)
  }
}
