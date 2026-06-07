import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  eslint.configs.recommended,
  ...tseslint.configs.strict,
  {
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [{ name: 'axios', message: 'Use @fatnet/http-client instead.' }],
        },
      ],
      'no-restricted-globals': [
        'error',
        {
          name: 'fetch',
          message: 'Use @fatnet/http-client instead.',
        },
      ],
      '@typescript-eslint/no-extraneous-class': ['error', { allowWithDecorator: true }],
    },
  },
  {
    files: ['services/**/*.ts'],
    rules: {
      'no-restricted-globals': [
        'error',
        {
          name: 'console',
          message: 'Use LoggerService from @fatnet-service/logger instead.',
        },
        {
          name: 'fetch',
          message: 'Use @fatnet-service/http-client instead.',
        },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: "MemberExpression[object.name='process'][property.name='env']",
          message: 'Use @fatnet/config instead.',
        },
      ],
    },
  },
  {
    files: ['services/infra/logger/**/*.ts', 'services/http-client/**/*.ts'],
    rules: {
      'no-restricted-globals': 'off',
    },
  },
  {
    files: ['services/infra/prisma/seeds/**/*.ts'],
    rules: {
      'no-restricted-globals': 'off',
      'no-restricted-syntax': 'off',
    },
  },
  {
    ignores: ['node_modules/', 'dist/', '.turbo/', '**/*.js', '**/*.d.ts'],
  },
);
