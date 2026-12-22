import checkFile from 'eslint-plugin-check-file'
import simpleImportSort from 'eslint-plugin-simple-import-sort'
import tseslint from 'typescript-eslint'

/**
 * Cấu hình ESLint dùng chung cho mọi package TypeScript trong repo.
 * Mỗi package gọi base(import.meta.dirname) để luật có thông tin kiểu đọc đúng tsconfig.
 * Luật ranh giới kiến trúc nằm ở eslint.config.mjs của từng app.
 */
export function base(tsconfigRootDir) {
  return [
    {
      ignores: [
        '**/dist/**',
        '**/.next/**',
        '**/generated/**',
        '**/next-env.d.ts',
        'src/schema.ts',
      ],
    },
    ...tseslint.configs.recommendedTypeChecked,
    {
      languageOptions: {
        parserOptions: { projectService: true, tsconfigRootDir },
      },
      plugins: { 'simple-import-sort': simpleImportSort, 'check-file': checkFile },
      rules: {
        '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
        '@typescript-eslint/consistent-type-imports': 'error',
        '@typescript-eslint/no-import-type-side-effects': 'error',
        // test() của node:test trả về promise nhưng runner tự chờ
        '@typescript-eslint/no-floating-promises': [
          'error',
          {
            allowForKnownSafeCalls: [
              { from: 'package', package: 'node:test', name: ['test', 'it', 'describe', 'suite'] },
            ],
          },
        ],
        'simple-import-sort/imports': 'error',
        'simple-import-sort/exports': 'error',
        'check-file/filename-naming-convention': [
          'error',
          { '**/*.{ts,tsx,js,mjs}': 'KEBAB_CASE' },
          { ignoreMiddleExtensions: true },
        ],
        'check-file/folder-naming-convention': ['error', { 'src/**/': 'KEBAB_CASE' }],
      },
    },
    {
      files: ['**/*.{js,mjs,cjs}'],
      ...tseslint.configs.disableTypeChecked,
    },
  ]
}

export { default as boundaries } from 'eslint-plugin-boundaries'
