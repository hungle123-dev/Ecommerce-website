import { randomUUID } from 'node:crypto'

import { type ArgumentsHost, Catch, type ExceptionFilter } from '@nestjs/common'

import { type HttpRequest, type HttpResponse, pathOf } from '../http/http-types'
import { describeError, log } from '../logging/logger'
import { currentRequestId } from '../request-context/request-context'
import { ApiException } from './api-exception'
import { buildProblem } from './problem-details'

export const PROBLEM_CONTENT_TYPE = 'application/problem+json; charset=utf-8'

/** Bộ lọc toàn cục: mọi lỗi thành `application/problem+json`, chi tiết nội bộ chỉ vào log */
@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp()
    const request = http.getRequest<HttpRequest>()
    const response = http.getResponse<HttpResponse>()
    const requestId = currentRequestId() ?? randomUUID()
    const problem = buildProblem(exception, pathOf(request), requestId)

    if (problem.status >= 500) {
      log('error', 'request_failed', { code: problem.code, error: describeError(exception) })
    }
    if (exception instanceof ApiException && exception.headers) {
      for (const [name, value] of Object.entries(exception.headers)) response.setHeader(name, value)
    }
    response.setHeader('X-Request-Id', requestId)
    response.setHeader('Content-Type', PROBLEM_CONTENT_TYPE)
    response.status(problem.status).json(problem)
  }
}
