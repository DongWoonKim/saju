# 파이프라인 결과 — 프로필 이미지 업로드 기능 구현

생성일: 2026-03-21

---

## 1. 변경한 파일 목록

### 백엔드 수정
| 파일 | 변경 내용 |
|------|-----------|
| `src/entity/profile.entity.ts` | `profileImageUrl` 컬럼 추가 (varchar 500, nullable) |
| `src/model/user.model.ts` | `Profile` 클래스에 `profileImageUrl` 필드 추가 |
| `src/service/user.service.ts` | `updateProfileImage()` 메서드 추가 |
| `src/controller/user.controller.ts` | `POST :id/image` 엔드포인트 추가 (multer FileInterceptor) |
| `src/main.ts` | `/uploads` 정적 파일 서빙 미들웨어 추가 |
| `package.json` | `@types/multer` devDependency 추가 |

### 프론트엔드 수정
| 파일 | 변경 내용 |
|------|-----------|
| `public/js/app.v3.js` | 프로필 이미지 조건부 렌더링 (이미지/이니셜 폴백), 이미지 업로드 UI, 매치 카드 아바타 |
| `public/css/style.css` | `.profile-img`, `.match-avatar`, 아바타 호버 오버레이 스타일 추가 |

### 테스트 수정
| 파일 | 변경 내용 |
|------|-----------|
| `src/controller/user.controller.spec.ts` | `uploadImage` 테스트 3건 추가 (성공, 404, 403) |
| `src/service/user.service.spec.ts` | `updateProfileImage` 테스트 추가 |

### 인프라
| 파일 | 변경 내용 |
|------|-----------|
| `uploads/profiles/` | 이미지 저장 디렉토리 생성 |

---

## 2. API 엔드포인트

### 신규: 프로필 이미지 업로드

| 메서드 | URL | 인증 | 설명 |
|--------|-----|------|------|
| `POST` | `/api/profiles/:id/image` | JWT 필수 | 프로필 이미지 업로드 |

**요청 형식**: `multipart/form-data`

| 필드 | 타입 | 필수 | 설명 |
|------|------|------|------|
| `image` | File | O | 이미지 파일 (jpg/jpeg/png/gif/webp, 최대 5MB) |

**응답 예시**:
```json
{
  "id": 1,
  "userId": 1,
  "name": "김서연",
  "profileImageUrl": "/uploads/profiles/profile-1711021234567-987654321.jpg",
  ...
}
```

**에러 응답**:
| 코드 | 조건 |
|------|------|
| 400 | 이미지가 아닌 파일 업로드 시 |
| 401 | 인증 토큰 없음 |
| 403 | 본인 프로필이 아닌 경우 |
| 404 | 프로필을 찾을 수 없는 경우 |

### 기존 엔드포인트 (변경 없음)

| 메서드 | URL | 설명 |
|--------|-----|------|
| `POST` | `/api/auth/register` | 회원가입 |
| `POST` | `/api/auth/login` | 로그인 |
| `GET` | `/api/auth/me` | 내 정보 조회 |
| `POST` | `/api/profiles` | 프로필 생성 |
| `GET` | `/api/profiles` | 전체 프로필 조회 |
| `GET` | `/api/profiles/:id` | 프로필 상세 (응답에 `profileImageUrl` 포함) |
| `PATCH` | `/api/profiles/:id` | 프로필 수정 |
| `DELETE` | `/api/profiles/:id` | 프로필 삭제 |
| `GET` | `/api/profiles/:id/matches` | 매칭 목록 |
| `GET` | `/api/compatibility/:id1/:id2` | 궁합 분석 |
| `POST` | `/api/date-requests` | 데이트 신청 |
| `PATCH` | `/api/date-requests/:id/respond` | 데이트 응답 |
| `GET` | `/api/date-requests/sent` | 보낸 신청 |
| `GET` | `/api/date-requests/received` | 받은 신청 |
| `GET` | `/api/notifications` | 알림 목록 |
| `GET` | `/api/notifications/unread-count` | 안 읽은 알림 수 |
| `PATCH` | `/api/notifications/:id/read` | 알림 읽음 |
| `PATCH` | `/api/notifications/read-all` | 전체 읽음 |
| `POST` | `/api/saju` | 사주 계산 |
| `POST` | `/api/saju/yearly` | 연간 운세 |

---

## 3. 테스트 결과

```
Test Suites: 14 passed, 14 total
Tests:       169 passed, 169 total
Snapshots:   0 total
Time:        6.15 s
```

**전체 169개 테스트 통과 (실패 0건)**

### 커버리지

| 지표 | 달성 | 기준 | 상태 |
|------|------|------|------|
| Statements | 96.51% | 80% | ✅ 달성 |
| Branches | 80.26% | 80% | ✅ 달성 |
| Functions | 98.70% | 80% | ✅ 달성 |
| Lines | 96.69% | 80% | ✅ 달성 |

### 파일별 커버리지 상세

| 영역 | Stmts | Branch | Funcs | Lines |
|------|-------|--------|-------|-------|
| auth/ | 100% | 86.11% | 100% | 100% |
| controller/ | 94.64% | 78.16% | 92% | 93.75% |
| gateway/ | 100% | 85.71% | 100% | 100% |
| model/ | 100% | 100% | 100% | 100% |
| service/ | 96.29% | 80.07% | 100% | 96.60% |

---

## 4. 프론트엔드 동작 설명

### 프로필 이미지 표시 로직
- `profileImageUrl`이 있으면 → `<img>` 태그로 원형 프로필 이미지 표시
- `profileImageUrl`이 없으면 → 기존 이니셜(이름 첫 글자) 폴백 유지

### 이미지 업로드 UX
1. 내 프로필 상세 페이지에서 아바타 영역 호버 → 카메라 아이콘 오버레이 표시
2. 아바타 클릭 → 파일 선택 다이얼로그
3. 이미지 선택 → `POST /api/profiles/:id/image`로 업로드
4. 성공 시 토스트 알림 + 프로필 자동 새로고침

### 매치 카드 아바타
- 인연 탐색 화면의 매치 카드에 48px 원형 아바타 추가
- 프로필 이미지 있으면 이미지, 없으면 이니셜 표시

---

## 5. 에이전트 실행 결과

| 에이전트 | 작업 | 결과 |
|----------|------|------|
| 백엔드 | Entity/Service/Controller 수정, multer 설정 | ✅ 완료 |
| 프론트엔드 | 조건부 렌더링, 업로드 UI, CSS | ✅ 완료 |
| 테스트 보완 | uploadImage 테스트 4건 추가 | ✅ 169 tests passed |
