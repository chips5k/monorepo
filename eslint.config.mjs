import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import eslintConfigPrettier from 'eslint-config-prettier';

export default [
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/build/**',
      '**/_site/**',
      '**/.moon/**',
      '**/.volumes/**',
      '**/.venv/**',
      '**/generated/**',
      'repos/interviews/spreadsheet-parser/**',
      'repos/ai-experiments/imagene-web/public/ghspa.js',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    rules: {
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-require-imports': 'off',
      '@typescript-eslint/no-this-alias': 'off',
      'prefer-const': 'warn',
      'no-var': 'warn',
      'no-prototype-builtins': 'warn',
      'no-redeclare': 'warn',
      'no-compare-neg-zero': 'warn',
      'no-unreachable': 'warn',
      'no-dupe-class-members': 'warn',
      'no-dupe-keys': 'warn',
      'no-empty': 'warn',
      'no-undef': 'off',
    },
  },
  eslintConfigPrettier,
];
