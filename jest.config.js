/** @type {import('jest').Config} */
module.exports = {
  roots: ['<rootDir>/servidor/pruebas'],
  testEnvironment: 'node',
  transform: { '^.+\\.ts$': ['@swc/jest', { jsc: { parser: { syntax: 'typescript' }, target: 'es2022' } }] },
  collectCoverageFrom: ['servidor/src/**/*.ts', '!servidor/src/index.ts'],
};
