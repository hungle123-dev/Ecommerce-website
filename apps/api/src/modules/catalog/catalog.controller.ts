import { Controller, Get } from '@nestjs/common'
import { ApiOkResponse, ApiTags } from '@nestjs/swagger'

import { ApiProblemResponses } from '../../common/errors/api-problem-response.decorator'
import { CatalogService } from './catalog.service'
import { CategoryTreeResponseDto } from './dto/category-tree-response.dto'

@ApiTags('Catalog')
@Controller('categories')
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get('tree')
  @ApiOkResponse({ type: CategoryTreeResponseDto })
  @ApiProblemResponses(500)
  tree() {
    return this.catalog.categoryTree()
  }
}
