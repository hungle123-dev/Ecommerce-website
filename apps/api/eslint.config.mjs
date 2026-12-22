import { base, boundaries } from '@repo/eslint-config'

// Cùng module với file đang import
const sameModule = { captured: { module: '{{ from.element.captured.module }}' } }
const inModule = (...categories) => ({
  element: { type: 'module', ...sameModule },
  file: { categories },
})

export default [
  ...base(import.meta.dirname),
  {
    files: ['src/**/*.ts'],
    plugins: { boundaries },
    settings: {
      'import/resolver': { typescript: { project: import.meta.dirname + '/tsconfig.json' } },
      'boundaries/root-path': import.meta.dirname,
      'boundaries/elements': [
        { type: 'module', pattern: 'src/modules/*', capture: ['module'] },
        { type: 'infrastructure', pattern: 'src/infrastructure/*' },
        { type: 'common', pattern: 'src/common' },
        { type: 'config', pattern: 'src/config' },
        { type: 'generated', pattern: 'src/generated' },
      ],
      'boundaries/files': [
        { category: 'entry', pattern: 'src/*.ts' },
        { category: 'controller', pattern: '**/*.controller.ts' },
        { category: 'service', pattern: '**/*.service.ts' },
        { category: 'repository', pattern: '**/*.repository.ts' },
        { category: 'nest-module', pattern: '**/*.module.ts' },
        { category: 'use-case', pattern: '**/*.use-case.ts' },
        { category: 'job', pattern: '**/*.job.ts' },
        { category: 'dto', pattern: '**/dto/**' },
        { category: 'domain', pattern: '**/domain/**' },
        { category: 'test', pattern: '**/*.spec.ts' },
      ],
    },
    rules: {
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          checkInternals: true,
          message:
            'Vi phạm ranh giới kiến trúc: không được import {{ to.file.path }} từ đây. Xem mục "Quy tắc code" trong CLAUDE.md',
          policies: [
            // Điểm khởi động: nối module, cấu hình và hạ tầng
            {
              from: { file: { categories: 'entry' } },
              allow: {
                to: [
                  { file: { categories: 'entry' } },
                  { element: { type: 'module' }, file: { categories: 'nest-module' } },
                  { element: { type: ['common', 'config', 'infrastructure'] } },
                ],
              },
            },
            {
              from: { element: { type: 'config' } },
              allow: { to: { element: { type: 'config' } } },
            },
            {
              from: { element: { type: 'common' } },
              allow: { to: { element: { type: ['common', 'config'] } } },
            },
            {
              from: { element: { type: 'infrastructure' } },
              allow: {
                to: { element: { type: ['infrastructure', 'common', 'config', 'generated'] } },
              },
            },
            // Nest module nối các lớp trong module mình, module khác và hạ tầng
            {
              from: { file: { categories: 'nest-module' } },
              allow: {
                to: [
                  { element: { type: 'module', ...sameModule } },
                  { element: { type: 'module' }, file: { categories: 'nest-module' } },
                  // common: module đăng ký guard toàn cục (APP_GUARD) và cung cấp cổng cho common/auth
                  { element: { type: ['infrastructure', 'common'] } },
                ],
              },
            },
            // Controller chỉ gọi cổng vào: service hoặc use case, cùng DTO
            {
              from: { file: { categories: 'controller' } },
              allow: {
                to: [
                  inModule('service', 'use-case', 'dto'),
                  { element: { type: ['common', 'config'] } },
                ],
              },
            },
            // Use case điều phối service của nhiều module trong một transaction
            {
              from: { file: { categories: 'use-case' } },
              allow: {
                to: [
                  inModule('repository', 'domain', 'dto'),
                  { element: { type: 'module' }, file: { categories: 'service' } },
                  { element: { type: ['infrastructure', 'common', 'generated', 'config'] } },
                ],
              },
            },
            // Service: quy tắc nghiệp vụ, dùng repository của module mình, service module khác và common
            // (ném ApiException, lấy request ID). Repository và domain không được import common.
            {
              from: { file: { categories: 'service' } },
              allow: {
                to: [
                  inModule('repository', 'domain', 'dto'),
                  { element: { type: 'module' }, file: { categories: 'service' } },
                  { element: { type: ['common', 'generated', 'config'] } },
                ],
              },
            },
            // Repository: nơi duy nhất trong module gọi Prisma
            {
              from: { file: { categories: 'repository' } },
              allow: {
                to: [
                  inModule('domain', 'dto'),
                  { element: { type: ['infrastructure', 'generated'] } },
                ],
              },
            },
            {
              from: { file: { categories: 'job' } },
              allow: {
                to: [
                  inModule('service', 'use-case', 'domain'),
                  { element: { type: ['infrastructure', 'common'] } },
                ],
              },
            },
            { from: { file: { categories: 'dto' } }, allow: { to: inModule('dto', 'domain') } },
            // Domain là TypeScript thuần
            { from: { file: { categories: 'domain' } }, allow: { to: inModule('domain') } },
            // Test được import mọi thứ của module mình
            {
              from: { file: { categories: 'test' } },
              allow: {
                to: [
                  { element: { type: 'module', ...sameModule } },
                  // Service của module khác: để dựng stub cho phụ thuộc của service đang test
                  { element: { type: 'module' }, file: { categories: 'service' } },
                  { element: { type: ['generated', 'infrastructure', 'config', 'common'] } },
                ],
              },
            },
          ],
        },
      ],
    },
  },
  // Domain không phụ thuộc framework hay ORM
  {
    files: ['src/modules/*/**/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@nestjs/*', '@prisma/*', 'class-validator', 'class-transformer'],
              message: 'domain/ là TypeScript thuần, không phụ thuộc NestJS, Prisma hay DTO.',
            },
          ],
        },
      ],
    },
  },
]
