// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config')
const expoConfig = require('eslint-config-expo/flat')

module.exports = defineConfig([
  expoConfig,
  { ignores: ['dist/*', '.expo/*'] },
  // Expo modules re-export through `export *`, which this rule cannot follow; TypeScript checks names.
  { rules: { 'import/namespace': 'off' } },
  {
    files: ['src/**'],
    ignores: ['src/ui/icons.ts'],
    rules: { 'no-restricted-imports': ['error', { paths: [{ name: 'lucide-react-native', message: "Import icons from '@/ui/icons': the package entry loads every icon at launch." }] }] },
  },
])
