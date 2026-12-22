import { base } from '@repo/eslint-config'

export default [
  ...base(import.meta.dirname),
  {
    rules: {
      // Package dùng cả ở trình duyệt và server: chỉ hằng số và hàm thuần
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '@nestjs/*',
                '@prisma/*',
                'prisma',
                'next',
                'next/*',
                'react',
                'react-dom',
                'node:*',
              ],
              message:
                '@repo/shared chỉ chứa hằng số và hàm thuần, không phụ thuộc framework hay Node.',
            },
          ],
        },
      ],
    },
  },
]
