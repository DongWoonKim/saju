#!/bin/bash
# 파이프라인 완료 시 슬랙 알림
# 환경변수: SLACK_WEBHOOK_URL

LATEST=$(ls -t reports/REPORT_*.md 2>/dev/null | head -1)
if [[ -z "$LATEST" ]]; then
  echo "보고서 없음"
  exit 0
fi

# 커버리지 추출
COVERAGE=$(grep -oP 'Statements\s*:\s*\K[\d.]+' "$LATEST" 2>/dev/null || echo "N/A")
# 통과/실패 추출
PASSED=$(grep -oP 'passed\s*:\s*\K\d+' "$LATEST" 2>/dev/null || echo "?")
FAILED=$(grep -oP 'failed\s*:\s*\K\d+' "$LATEST" 2>/dev/null || echo "?")

STATUS_EMOJI="✅"
[[ "$FAILED" != "0" && "$FAILED" != "?" ]] && STATUS_EMOJI="⚠️"

SUMMARY=$(head -30 "$LATEST")

if [[ -n "${SLACK_WEBHOOK_URL:-}" ]]; then
  curl -s -X POST "$SLACK_WEBHOOK_URL" \
    -H 'Content-type: application/json' \
    -d "{
      \"text\": \"${STATUS_EMOJI} *Claude 파이프라인 완료*\n커버리지: ${COVERAGE}% | 통과: ${PASSED} | 실패: ${FAILED}\n\`\`\`${SUMMARY}\`\`\`\"
    }"
else
  echo "[$STATUS_EMOJI] 파이프라인 완료"
  echo "커버리지: ${COVERAGE}% | 통과: ${PASSED} | 실패: ${FAILED}"
  echo "보고서: $LATEST"
fi
