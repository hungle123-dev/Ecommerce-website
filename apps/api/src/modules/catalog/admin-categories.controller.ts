import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Res,
} from '@nestjs/common'
import {
  ApiCreatedResponse,
  ApiHeader,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger'
import { PERMISSIONS } from '@repo/shared'

import { Authenticated, CurrentPrincipal } from '../../common/auth/auth.decorators'
import type { Principal } from '../../common/auth/principal'
import { ApiProblemResponses } from '../../common/errors/api-problem-response.decorator'
import type { HttpResponse } from '../../common/http/http-types'
import { etagOf, IfMatchVersion } from '../../common/http/if-match'
import { CatalogService } from './catalog.service'
import {
  AdminCategoryDto,
  AdminCategoryListDto,
  CreateCategoryDto,
  ReorderCategoriesDto,
  UpdateCategoryDto,
} from './dto/admin-category.dto'

const IF_MATCH = { name: 'If-Match', required: true, description: 'Phiên bản đã đọc, ví dụ "3"' }

@ApiTags('Admin categories')
@Controller('admin/categories')
@Authenticated(PERMISSIONS.CATALOG_WRITE)
export class AdminCategoriesController {
  constructor(private readonly catalog: CatalogService) {}

  @Get()
  @ApiOkResponse({ type: AdminCategoryListDto })
  list(): Promise<AdminCategoryListDto> {
    return this.catalog.adminCategories()
  }

  @Post()
  @ApiCreatedResponse({ type: AdminCategoryDto })
  @ApiProblemResponses(400, 409)
  async create(
    @Body() body: CreateCategoryDto,
    @CurrentPrincipal() actor: Principal,
    @Res({ passthrough: true }) response: HttpResponse,
  ): Promise<AdminCategoryDto> {
    const created = await this.catalog.createCategory(body, actor)
    response.setHeader('ETag', etagOf(created.version))
    return created
  }

  /** Sắp lại thứ tự các con của một cha */
  @Put('order')
  @ApiOkResponse({ type: AdminCategoryListDto })
  @ApiProblemResponses(400, 409)
  reorder(
    @Body() body: ReorderCategoriesDto,
    @CurrentPrincipal() actor: Principal,
  ): Promise<AdminCategoryListDto> {
    return this.catalog.reorderCategories(body, actor)
  }

  @Patch(':id')
  @ApiHeader(IF_MATCH)
  @ApiOkResponse({ type: AdminCategoryDto })
  @ApiProblemResponses(400, 404, 409, 412, 428)
  async update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @IfMatchVersion() version: number,
    @Body() body: UpdateCategoryDto,
    @CurrentPrincipal() actor: Principal,
    @Res({ passthrough: true }) response: HttpResponse,
  ): Promise<AdminCategoryDto> {
    const updated = await this.catalog.updateCategory(id, version, body, actor)
    response.setHeader('ETag', etagOf(updated.version))
    return updated
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiHeader(IF_MATCH)
  @ApiNoContentResponse()
  @ApiProblemResponses(404, 409, 412, 428)
  remove(
    @Param('id', new ParseUUIDPipe()) id: string,
    @IfMatchVersion() version: number,
    @CurrentPrincipal() actor: Principal,
  ): Promise<void> {
    return this.catalog.deleteCategory(id, version, actor)
  }
}
