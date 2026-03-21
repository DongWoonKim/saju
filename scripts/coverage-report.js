#!/usr/bin/env node
/**
 * coverage/coverage-summary.json 을 읽어
 * reports/coverage-gap.md 생성
 * 에이전트 C가 미달 항목 파악에 사용
 */
const fs = require('fs');
const path = require('path');

const THRESHOLD = 80;
const summaryPath = path.join(__dirname, '..', 'coverage', 'coverage-summary.json');
const reportDir = path.join(__dirname, '..', 'reports');
const reportPath = path.join(reportDir, 'coverage-gap.md');

if (!fs.existsSync(summaryPath)) {
  console.error('coverage-summary.json 없음. npm run test:cov 먼저 실행하세요.');
  process.exit(1);
}

fs.mkdirSync(reportDir, { recursive: true });

const summary = JSON.parse(fs.readFileSync(summaryPath, 'utf8'));
const metrics = ['statements', 'branches', 'functions', 'lines'];

const gaps = [];   // { file, metric, pct }
const totals = summary.total;

// 전체 요약
const globalLines = metrics.map(m => {
  const pct = totals[m].pct;
  const ok = pct >= THRESHOLD;
  return `| ${m.padEnd(10)} | ${pct.toFixed(1).padStart(5)}% | ${ok ? '✅' : '❌ 미달'} |`;
});

// 파일별 미달 추출
for (const [file, data] of Object.entries(summary)) {
  if (file === 'total') continue;
  for (const m of metrics) {
    const pct = data[m].pct;
    if (pct < THRESHOLD) {
      gaps.push({ file: file.replace(process.cwd(), ''), metric: m, pct });
    }
  }
}

const gapTable = gaps.length === 0
  ? '_미달 파일 없음 — 모든 지표 80% 이상 달성_\n'
  : ['| 파일 | 지표 | 커버리지 |',
     '|------|------|----------|',
     ...gaps.map(g => `| \`${g.file}\` | ${g.metric} | ${g.pct.toFixed(1)}% |`)
    ].join('\n') + '\n';

const report = `# 커버리지 갭 분석
생성: ${new Date().toISOString()}
기준: 모든 지표 ≥ ${THRESHOLD}%

## 전체 요약
| 지표 | 달성 | 상태 |
|------|------|------|
${globalLines.join('\n')}

## 미달 파일 목록
${gapTable}
## 에이전트 C 다음 액션
${gaps.length === 0
  ? '- 없음. 파이프라인 계속 진행.'
  : gaps.map(g => `- \`${g.file}\` → ${g.metric} ${g.pct.toFixed(1)}% (${(THRESHOLD - g.pct).toFixed(1)}%p 부족) → 테스트 추가 필요`).join('\n')
}
`;

fs.writeFileSync(reportPath, report, 'utf8');
console.log(`커버리지 갭 보고서: ${reportPath}`);

// 미달 있으면 non-zero exit (CI 파이프라인 중단)
if (gaps.length > 0) {
  console.error(`\n❌ ${gaps.length}개 파일에서 커버리지 ${THRESHOLD}% 미달`);
  process.exit(1);
}
console.log(`\n✅ 모든 지표 ${THRESHOLD}% 이상 달성`);
