import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common'
import { ApiCreatedResponse, ApiHeader, ApiOkResponse, ApiTags } from '@nestjs/swagger'
import { PERMISSIONS } from '@repo/shared'

import { Authenticated, CurrentPrincipal } from '../../common/auth/auth.decorators'
import type { Principal } from '../../common/auth/principal'
import { ApiProblemResponses } from '../../common/errors/api-problem-response.decorator'
import type { HttpResponse } from '../../common/http/http-types'
import { etagOf, IfMatchVersion } from '../../common/http/if-match'
import {
  AdminColorwayDto,
  AdminProductDetailDto,
  AdminProductListDto,
  AdminSkuDto,
  CreateColorwayDto,
  CreateProductDto,
  CreateSkuDto,
  ListProductsQueryDto,
  UpdateColorwayDto,
  UpdateProductDto,
  UpdateSkuDto,
} from './dto/admin-product.dto'
import { ProductService } from './product.service'

const IF_MATCH = { name: 'If-Match', required: true, description: 'Phiên bản đã đọc, ví dụ "3"' }

@ApiTags('Admin products')
@Controller('admin')
@Authenticated(PERMISSIONS.CATALOG_WRITE)
export class AdminProductsController {
  constructor(private readonly products: ProductService) {}

  @Get('products')
  @ApiOkResponse({ type: AdminProductListDto })
  @ApiProblemResponses(400)
  list(@Query() query: ListProductsQueryDto): Promise<AdminProductListDto> {
    return this.products.list(query)
  }

  @Post('products')
  @ApiCreatedResponse({ type: AdminProductDetailDto })
  @ApiProblemResponses(400)
  async create(
    @Body() body: CreateProductDto,
    @CurrentPrincipal() actor: Principal,
    @Res({ passthrough: true }) response: HttpResponse,
  ): Promise<AdminProductDetailDto> {
    return withEtag(response, await this.products.create(body, actor))
  }

  @Get('products/:id')
  @ApiOkResponse({ type: AdminProductDetailDto })
  @ApiProblemResponses(404)
  async detail(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Res({ passthrough: true }) response: HttpResponse,
  ): Promise<AdminProductDetailDto> {
    return withEtag(response, await this.products.detail(id))
  }

  @Patch('products/:id')
  @ApiHeader(IF_MATCH)
  @ApiOkResponse({ type: AdminProductDetailDto })
  @ApiProblemResponses(400, 404, 409, 412, 428)
  async update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @IfMatchVersion() version: number,
    @Body() body: UpdateProductDto,
    @CurrentPrincipal() actor: Principal,
    @Res({ passthrough: true }) response: HttpResponse,
  ): Promise<AdminProductDetailDto> {
    return withEtag(response, await this.products.update(id, version, body, actor))
  }

  @Post('products/:id/unpublish')
  @HttpCode(200)
  @ApiHeader(IF_MATCH)
  @ApiOkResponse({ type: AdminProductDetailDto })
  @ApiProblemResponses(404, 409, 412, 428)
  async unpublish(
    @Param('id', new ParseUUIDPipe()) id: string,
    @IfMatchVersion() version: number,
    @CurrentPrincipal() actor: Principal,
    @Res({ passthrough: true }) response: HttpResponse,
  ): Promise<AdminProductDetailDto> {
    return withEtag(response, await this.products.unpublish(id, version, actor))
  }

  @Post('products/:id/archive')
  @HttpCode(200)
  @ApiHeader(IF_MATCH)
  @ApiOkResponse({ type: AdminProductDetailDto })
  @ApiProblemResponses(404, 409, 412, 428)
  async archive(
    @Param('id', new ParseUUIDPipe()) id: string,
    @IfMatchVersion() version: number,
    @CurrentPrincipal() actor: Principal,
    @Res({ passthrough: true }) response: HttpResponse,
  ): Promise<AdminProductDetailDto> {
    return withEtag(response, await this.products.archive(id, version, actor))
  }

  @Post('products/:id/colorways')
  @ApiCreatedResponse({ type: AdminColorwayDto })
  @ApiProblemResponses(400, 404, 409)
  async addColorway(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: CreateColorwayDto,
    @CurrentPrincipal() actor: Principal,
    @Res({ passthrough: true }) response: HttpResponse,
  ): Promise<AdminColorwayDto> {
    return withEtag(response, await this.products.addColorway(id, body, actor))
  }

  @Patch('colorways/:id')
  @ApiHeader(IF_MATCH)
  @ApiOkResponse({ type: AdminColorwayDto })
  @ApiProblemResponses(400, 404, 409, 412, 428)
  async updateColorway(
    @Param('id', new ParseUUIDPipe()) id: string,
    @IfMatchVersion() version: number,
    @Body() body: UpdateColorwayDto,
    @CurrentPrincipal() actor: Principal,
    @Res({ passthrough: true }) response: HttpResponse,
  ): Promise<AdminColorwayDto> {
    return withEtag(response, await this.products.updateColorway(id, version, body, actor))
  }

  @Post('colorways/:id/skus')
  @ApiCreatedResponse({ type: AdminSkuDto })
  @ApiProblemResponses(400, 404, 409)
  addSku(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: CreateSkuDto,
    @CurrentPrincipal() actor: Principal,
  ): Promise<AdminSkuDto> {
    return this.products.addSku(id, body, actor)
  }

  @Patch('skus/:id')
  @ApiOkResponse({ type: AdminSkuDto })
  @ApiProblemResponses(400, 404)
  updateSku(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: UpdateSkuDto,
    @CurrentPrincipal() actor: Principal,
  ): Promise<AdminSkuDto> {
    return this.products.updateSku(id, body, actor)
  }
}

function withEtag<T extends { version: number }>(response: HttpResponse, body: T): T {
  response.setHeader('ETag', etagOf(body.version))
  return body
}
