import next from '@next/eslint-plugin-next'
import { base, boundaries } from '@repo/eslint-config'
import reactHooks from 'eslint-plugin-react-hooks'

export default [
  ...base(import.meta.dirname),
  reactHooks.configs.flat.recommended,
  {
    plugins: { '@next/next': next },
    rules: { ...next.configs.recommended.rules, ...next.configs['core-web-vitals'].rules },
  },
  {
    rules: {
      // Thư mục trong app/ theo quy ước App Router: (group), [slug], [...path]
      'check-file/folder-naming-convention': [
        'error',
        { 'src/app/**/': 'NEXT_JS_APP_ROUTER_CASE', 'src/!(app)/**/': 'KEBAB_CASE' },
      ],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { boundaries },
    settings: {
      'import/resolver': { typescript: { project: import.meta.dirname + '/tsconfig.json' } },
      'boundaries/root-path': import.meta.dirname,
      'boundaries/elements': [
        { type: 'app', pattern: 'src/app' },
        { type: 'feature', pattern: 'src/features/*', capture: ['feature'] },
        { type: 'components', pattern: 'src/components' },
        { type: 'lib', pattern: 'src/lib' },
      ],
    },
    rules: {
      // Chiều phụ thuộc: app → features → components → lib
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          checkInternals: true,
          message:
            'Vi phạm ranh giới kiến trúc: không được import {{ to.file.path }} từ đây. Chiều phụ thuộc là app → features → components → lib, tính năng không import lẫn nhau',
          policies: [
            {
              from: { element: { type: 'app' } },
              allow: { to: { element: { type: ['app', 'feature', 'components', 'lib'] } } },
            },
            {
              from: { element: { type: 'feature' } },
              allow: {
                to: [
                  {
                    element: {
                      type: 'feature',
                      captured: { feature: '{{ from.element.captured.feature }}' },
                    },
                  },
                  { element: { type: ['components', 'lib'] } },
                ],
              },
            },
            {
              from: { element: { type: 'components' } },
              allow: { to: { element: { type: ['components', 'lib'] } } },
            },
            { from: { element: { type: 'lib' } }, allow: { to: { element: { type: 'lib' } } } },
          ],
        },
      ],
    },
  },
]
