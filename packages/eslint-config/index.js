import tseslint from 'typescript-eslint'
export default [
  { ignores: ['**/generated/**', '**/dist/**', '**/.next/**', 'src/schema.ts'] },
  ...tseslint.configs.recommended,
  { rules: { '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }] } },
]
