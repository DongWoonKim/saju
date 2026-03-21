# 사주연분 (SajuYeonbun)

사주팔자 궁합 분석 기반 소개팅 웹 애플리케이션

## 소개

사주연분은 한국 전통 사주팔자(四柱八字) 이론을 활용하여 사용자 간 궁합을 분석하고, 운명의 상대를 찾아주는 소개팅 서비스입니다.

### 주요 기능

- **사주 분석** — 생년월일시를 기반으로 사주팔자(년주/월주/일주/시주) 자동 계산
- **일간 풀이** — 10천간별 성격, 강점, 약점 상세 해석
- **오행 분석** — 목화토금수 분포, 신강/신약 판단, 용신/기신 도출
- **대운 분석** — 10년 단위 8개 대운 흐름 (나이대별 맞춤 해석)
- **총운** — 재물운, 연애운, 사업운, 가정운 종합 분석
- **연간 운세** — 특정 연도의 세운 분석 + 월별 하이라이트
- **궁합 분석** — 7가지 알고리즘으로 100점 만점 궁합 점수 산출
  - 천간합, 지지육합, 지지충, 오행보완, 용신시너지, 일간상생, 지지삼합
- **인연 탐색** — 프로필 기반 매칭, 궁합 점수순 정렬
- **데이트 신청** — 실시간 WebSocket 알림 지원
- **프로필 이미지** — 이미지 업로드 + 이니셜 폴백

## 기술 스택

| 영역 | 기술 |
|------|------|
| Backend | NestJS 11, TypeScript 5 |
| Database | MySQL (TypeORM) |
| Auth | JWT + Passport |
| Realtime | Socket.IO (WebSocket) |
| Frontend | Vanilla JS + jQuery |
| Test | Jest + Supertest |
| CI | GitHub Actions |

## 시작하기

### 사전 요구사항

- Node.js 20+
- MySQL 8+

### 설치

```bash
git clone https://github.com/DongWoonKim/saju.git
cd saju
npm install
```

### 환경 변수

`.env` 파일을 생성하거나 환경 변수를 설정합니다:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USERNAME=root
DB_PASSWORD=
DB_DATABASE=saju_dating
JWT_SECRET=your-secret-key
```

### 실행

```bash
# 개발 모드 (watch)
npm run start:dev

# 프로덕션 빌드
npm run build
npm run start:prod
```

서버 시작 후 http://localhost:3000 접속

### 테스트

```bash
# 단위 테스트
npm run test

# 커버리지 리포트
npm run test:cov

# CI용 (80% 미달 시 실패)
npm run test:cov:check
```

## API 엔드포인트

### 인증

| 메서드 | URL | 설명 |
|--------|-----|------|
| POST | `/api/auth/register` | 회원가입 |
| POST | `/api/auth/login` | 로그인 |
| GET | `/api/auth/me` | 내 정보 조회 |

### 프로필

| 메서드 | URL | 설명 |
|--------|-----|------|
| POST | `/api/profiles` | 프로필 생성 |
| GET | `/api/profiles` | 전체 프로필 조회 |
| GET | `/api/profiles/:id` | 프로필 상세 |
| PATCH | `/api/profiles/:id` | 프로필 수정 |
| DELETE | `/api/profiles/:id` | 프로필 삭제 |
| POST | `/api/profiles/:id/image` | 프로필 이미지 업로드 |
| GET | `/api/profiles/:id/matches` | 매칭 목록 |

### 사주

| 메서드 | URL | 설명 |
|--------|-----|------|
| POST | `/api/saju` | 사주 분석 |
| POST | `/api/saju/yearly` | 연간 운세 |

### 궁합

| 메서드 | URL | 설명 |
|--------|-----|------|
| GET | `/api/compatibility/:id1/:id2` | 두 프로필 궁합 분석 |

### 데이트 신청

| 메서드 | URL | 설명 |
|--------|-----|------|
| POST | `/api/date-requests` | 데이트 신청 |
| PATCH | `/api/date-requests/:id/respond` | 수락/거절 |
| GET | `/api/date-requests/sent` | 보낸 신청 목록 |
| GET | `/api/date-requests/received` | 받은 신청 목록 |

### 알림

| 메서드 | URL | 설명 |
|--------|-----|------|
| GET | `/api/notifications` | 알림 목록 |
| GET | `/api/notifications/unread-count` | 안 읽은 알림 수 |
| PATCH | `/api/notifications/:id/read` | 알림 읽음 처리 |
| PATCH | `/api/notifications/read-all` | 전체 읽음 처리 |

## 프로젝트 구조

```
src/
├── auth/                  # 인증 (JWT, Passport)
├── controller/            # HTTP 컨트롤러
├── service/               # 비즈니스 로직
│   ├── saju.service.ts    # 사주 계산 엔진
│   ├── compatibility.service.ts  # 궁합 분석
│   ├── user.service.ts    # 프로필 CRUD
│   ├── date-request.service.ts   # 데이트 신청
│   └── notification.service.ts   # 알림
├── entity/                # TypeORM 엔티티
├── model/                 # DTO / 데이터 모델
└── gateway/               # WebSocket 게이트웨이

public/                    # 프론트엔드 (정적 파일)
scripts/                   # CI/CD 스크립트
reports/                   # 파이프라인 리포트
```

## 궁합 알고리즘

7가지 카테고리로 최대 100점 산출:

| 카테고리 | 최대 점수 | 설명 |
|----------|-----------|------|
| 천간합 (天干合) | 15점 | 천간 간 합의 조화 (일주 가중치) |
| 지지육합 (地支六合) | 15점 | 지지 간 육합 관계 |
| 지지충 (地支沖) | -10점 | 지지 간 충돌 감점 |
| 오행보완 (五行補完) | 30점 | 부족한 오행 상호 보완 + 균형도 |
| 용신시너지 (用神相助) | 20점 | 상대의 강한 기운이 나의 용신 충족 |
| 일간상생 (日干相生) | 10점 | 일간 오행의 상생/비화/상극 |
| 지지삼합 (地支三合) | 10점 | 삼합/반삼합 보너스 |

## 라이선스

Copyright (c) 2026 DongWoonKim. All rights reserved.
