import eslintConfigNext from "eslint-config-next";

export default [
  {
    plugins: {
      '@next/next': eslintConfigNext.plugins['@next/next'],
    },
    rules: {
      ...eslintConfigNext.rules,
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
      'react/no-unescaped-entities': 'off',
    },
  },
];