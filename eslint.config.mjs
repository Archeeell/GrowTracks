import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import prettier from 'eslint-config-prettier';
import tseslint from 'typescript-eslint';

const spikesImportPattern = {
  group: ['spikes', 'spikes/*', '**/spikes', '**/spikes/*', '**/spikes/**'],
  message: 'Workspace packages and apps must never import from spikes/.',
};

export default defineConfig(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.wrangler/**',
      '**/coverage/**',
      '**/playwright-report/**',
      '**/test-results/**',
      '.claude/**',
      '.opencode/**',
      '.agents/**',
      'spikes/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strict,
  {
    files: ['**/*.{ts,tsx,mts,cts}'],
    rules: {
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  {
    files: ['packages/contract/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@growtracks/*'],
              message: 'packages/contract must not import other workspace packages.',
            },
            spikesImportPattern,
          ],
        },
      ],
    },
  },
  {
    files: ['packages/db/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@growtracks/*'],
              message: 'packages/db must not import other workspace packages.',
            },
            spikesImportPattern,
          ],
        },
      ],
    },
  },
  {
    files: ['tools/catalog-import/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [spikesImportPattern],
        },
      ],
    },
  },
  {
    files: ['apps/web/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '@growtracks/api',
                '@growtracks/api/*',
                '@growtracks/db',
                '@growtracks/db/*',
                '@growtracks/catalog-import',
                '@growtracks/catalog-import/*',
              ],
              message: 'apps/web must only import shared code from @growtracks/contract.',
            },
            spikesImportPattern,
          ],
        },
      ],
    },
  },
  {
    files: ['apps/api/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '@growtracks/web',
                '@growtracks/web/*',
                '@growtracks/catalog-import',
                '@growtracks/catalog-import/*',
              ],
              message:
                'apps/api must only import shared code from @growtracks/contract and @growtracks/db.',
            },
            spikesImportPattern,
          ],
        },
      ],
    },
  },
  prettier,
);
