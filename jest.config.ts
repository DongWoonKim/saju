import type { Config } from 'jest';

const config: Config = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: 'src',
  testRegex: '.*\\.spec\\.ts$',
  transform: { '^.+\\.(t|j)s$': 'ts-jest' },
  collectCoverageFrom: [
    '**/*.ts',
    // 커버리지 제외 — 순수 데이터 클래스 / DI 설정 / 진입점
    '!**/*.module.ts',
    '!**/main.ts',
    '!**/*.command.ts',
    '!**/*.query.ts',
    '!**/*.event.ts',
    '!**/*.dto.ts',
    '!**/*.entity.ts',       // Entity는 별도 DB 테스트에서 검증
    '!**/migrations/**',
    '!**/*.read-model.ts',
    '!**/*.saga.ts',         // Saga는 e2e에서 통합 검증
    '!**/index.ts',
  ],
  coverageDirectory: '../coverage',
  coverageReporters: ['text', 'lcov', 'json-summary'],

  // ─── 핵심: 80% 미달 시 non-zero exit ───────────────────────
  coverageThreshold: {
    global: {
      statements: 80,
      branches: 80,
      functions: 80,
      lines: 80,
    },
  },

  testEnvironment: 'node',
};

export default config;
