#!/bin/bash
# ============================================================
# NestJS CQRS 멀티 에이전트 오케스트레이터
# 사용법: bash orchestrator.sh "도메인명" "작업 설명"
# 예시:  bash orchestrator.sh "order" "주문 생성/취소 CQRS 구현"
# ============================================================
set -euo pipefail

DOMAIN=${1:-""}
TASK=${2:-""}
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
REPORT="reports/REPORT_${TIMESTAMP}.md"

if [[ -z "$DOMAIN" || -z "$TASK" ]]; then
  echo "사용법: bash orchestrator.sh <domain> <task>"
  exit 1
fi

mkdir -p reports
LOG="reports/pipeline_${TIMESTAMP}.log"

echo "======================================" | tee -a "$LOG"
echo "파이프라인 시작: $TIMESTAMP"           | tee -a "$LOG"
echo "도메인: $DOMAIN | 작업: $TASK"         | tee -a "$LOG"
echo "======================================" | tee -a "$LOG"

# ── 오케스트레이터 프롬프트 ──────────────────────────────────
ORCHESTRATOR_PROMPT="
당신은 NestJS CQRS 프로젝트의 오케스트레이터입니다.
CLAUDE.md의 규칙을 반드시 따르세요.

도메인: ${DOMAIN}
작업: ${TASK}

다음 세 에이전트를 Task 도구로 동시에 실행하세요:

## 에이전트 A — 기능 개발
src/${DOMAIN}/commands/ 와 src/${DOMAIN}/queries/ 구현:
- Create / Update / Delete CommandHandler
- GetOne / GetList QueryHandler
- ${DOMAIN}.entity.ts (TypeORM)
- ${DOMAIN}.module.ts (CqrsModule import 포함)
- ${DOMAIN}.controller.ts (CommandBus / QueryBus 주입)
- 완료 후 agent-a-result.json 에 { status, files, errors } 저장

## 에이전트 B — 버그 픽스 + 엣지케이스
에이전트 A 결과를 검토하고:
- 누락된 예외 처리 (NotFoundException, ConflictException 등) 추가
- TypeORM 트랜잭션 누락 여부 점검 및 수정
- 발견한 버그마다 재현 테스트 케이스 추가
- 완료 후 agent-b-result.json 에 { status, fixed, testAdded } 저장

## 에이전트 C — 테스트 작성
각 Handler 단위 테스트 + Controller 통합 테스트:
- *.handler.spec.ts: CommandHandler / QueryHandler 각각
- *.saga.spec.ts: Saga 동작 검증
- ${DOMAIN}.e2e-spec.ts: Supertest 기반 엔드포인트 테스트
- npm run test:cov 실행 후 커버리지 확인
- 완료 후 agent-c-result.json 에 { status, coverage, passed, failed } 저장

---
세 에이전트 모두 완료 후:
1. 리뷰 에이전트를 실행하여 CQRS 패턴 준수 여부 검토
2. 최종 결과를 ${REPORT} 에 마크다운으로 작성
   형식:
   # 파이프라인 결과 — ${DOMAIN} (${TIMESTAMP})
   ## 구현 파일 목록
   ## 테스트 결과
   ## 커버리지
   ## 리뷰 에이전트 소견
   ## 남은 기술 부채
"

# 실행
claude --print "$ORCHESTRATOR_PROMPT" | tee -a "$REPORT"

echo ""
echo "======================================"
echo "완료! 보고서: $REPORT"
echo "======================================"
