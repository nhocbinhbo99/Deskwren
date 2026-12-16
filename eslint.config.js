'use strict';
const js = require('@eslint/js');
const globals = require('globals');

module.exports = [
  { ignores: ['node_modules/', 'public/fonts/', '**/*.min.js'] },
  js.configs.recommended,
  {
    files: ['**/*.js'],
    languageOptions: { ecmaVersion: 2023, sourceType: 'commonjs', globals: { ...globals.node } },
  },
  {
    files: ['public/**/*.js', 'extension/**/*.js'],
    languageOptions: {
      sourceType: 'script',
      globals: {
        ...globals.browser,
        ...globals.webextensions,
        ...globals.serviceworker,
        module: 'readonly',
        require: 'readonly',
        // public/*core.js nạp bằng <script> và gắn vào window
        ArtView: 'readonly',
        GroupCore: 'readonly',
        MemCore: 'readonly',
        MdCore: 'readonly',
        PluginUI: 'readonly',
        DirectUI: 'readonly',
        RoleCore: 'readonly',
      },
    },
  },
  {
    rules: {
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-unused-vars': ['error', { caughtErrors: 'none', ignoreRestSiblings: true, argsIgnorePattern: '^_' }],
      'no-redeclare': ['error', { builtinGlobals: false }],
      'no-irregular-whitespace': ['error', { skipRegExps: true, skipStrings: true }],
      // Mẫu "let x = mặc định; try { x = ... } catch {}" là cố ý
      'no-useless-assignment': 'off',
      // Regex lọc ký tự điều khiển (ANSI, tên file) là cố ý
      'no-control-regex': 'off',
      'preserve-caught-error': 'off',
      'no-useless-escape': 'error',
    },
  },
  {
    // Mã chạy trong trang qua Playwright page.evaluate
    files: ['test/artviewtest.js'],
    languageOptions: { globals: { document: 'readonly' } },
  },
];
