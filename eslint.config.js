// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'android/*', 'ios/*', '.expo/*', 'coverage/*'],
  },
  {
    files: ['**/__tests__/**', '**/*.test.js'],
    languageOptions: { globals: { describe: 'readonly', it: 'readonly', expect: 'readonly', test: 'readonly' } },
  },
]);
