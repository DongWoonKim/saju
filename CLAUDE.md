# NestJS CQRS 멀티 에이전트 파이프라인

## 프로젝트 스택
- Runtime: Node.js 20 + TypeScript 5
- Framework: NestJS 10
- CQRS: @nestjs/cqrs (CommandBus / QueryBus / EventBus)
- ORM: TypeORM (Write DB → PostgreSQL)
- Cache/ReadModel: Redis (Read 전용)
- Test: Jest + Supertest
- Lint: ESLint + Prettier

---

## 에이전트 역할 정의

### 오케스트레이터
- Task 도구로 하위 에이전트를 동시에 실행
- 모든 에이전트 완료 후 결과를 수집
- reports/REPORT_<timestamp>.md 에 최종 요약 작성
- 실패 시 해당 에이전트만 재시도 (최대 2회)

### 에이전트 A — 기능 개발
- Command / CommandHandler / Domain Entity 구현
- 파일 위치: src/<domain>/commands/
- 완료 조건: `npm run lint` 통과 + 빌드 성공

### 에이전트 B — 버그 픽스
- 에러 로그 분석 → 원인 파악 → 수정
- 수정 후 반드시 재현 테스트 케이스 추가
- 파일 위치: 해당 파일 직접 수정 + *.spec.ts 추가

### 에이전트 C — 테스트 작성
- Command / Query / Event 각각 단위 테스트
- 통합 테스트: Supertest로 Controller 엔드포인트 검증
- 완료 조건: `npm run test:cov` → **4개 지표 모두 80% 이상**
  - Statements ≥ 80%
  - Branches   ≥ 80%
  - Functions  ≥ 80%
  - Lines      ≥ 80%
- 80% 미달 시: 미달 파일을 특정하고 해당 파일 테스트를 추가한 뒤 재실행
- 재실행 후에도 미달이면 오케스트레이터에 미달 항목과 이유 보고 후 중단

### 리뷰 에이전트
- 코드 품질 검토 후 제안만 작성 (직접 수정 금지)
- 검토 항목: SRP 준수, Handler 내 비즈니스 로직 누수 여부, 이벤트 누락

---

## CQRS 파일 컨벤션

### 디렉토리 구조 (도메인별)
```
src/<domain>/
  commands/
    create-<domain>.command.ts        # Command 클래스
    create-<domain>.handler.ts        # CommandHandler
    update-<domain>.command.ts
    update-<domain>.handler.ts
  queries/
    get-<domain>.query.ts             # Query 클래스
    get-<domain>.handler.ts           # QueryHandler
    get-<domain>-list.query.ts
    get-<domain>-list.handler.ts
  events/
    <domain>-created.event.ts         # 도메인 이벤트
    <domain>-created.handler.ts       # EventHandler
  sagas/
    <domain>.saga.ts                  # 장기 트랜잭션
  <domain>.entity.ts                  # TypeORM Entity
  <domain>.module.ts
  <domain>.controller.ts
  <domain>.read-model.ts              # Redis Read 전용 모델
```

### Command 작성 규칙
```typescript
// command: 불변 데이터 클래스, 비즈니스 의도 표현
export class CreateUserCommand {
  constructor(
    public readonly email: string,
    public readonly name: string,
  ) {}
}

// handler: 단일 책임 — DB 쓰기 + 이벤트 발행만
@CommandHandler(CreateUserCommand)
export class CreateUserHandler implements ICommandHandler<CreateUserCommand> {
  constructor(
    @InjectRepository(User) private readonly repo: Repository<User>,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: CreateUserCommand) {
    const user = this.repo.create(command);
    await this.repo.save(user);
    this.eventBus.publish(new UserCreatedEvent(user.id));
    return user;
  }
}
```

### Query 작성 규칙
```typescript
// query handler: DB 조회만, 절대 쓰기 금지
@QueryHandler(GetUserQuery)
export class GetUserHandler implements IQueryHandler<GetUserQuery> {
  constructor(private readonly redis: Redis) {}

  async execute(query: GetUserQuery) {
    const cached = await this.redis.get(`user:${query.id}`);
    if (cached) return JSON.parse(cached);
    // fallback to read replica
  }
}
```

### Event / Saga 작성 규칙
- EventHandler: Read 모델(Redis) 동기화 전용
- Saga: 여러 도메인에 걸친 보상 트랜잭션
- Saga는 반드시 `ofType()` 연산자로 이벤트 필터링

---

## 공통 개발 규칙
- `any` 타입 금지 — 모든 타입 명시
- Handler에서 직접 HTTP 관련 코드 금지 (Controller 역할 분리)
- 도메인 이벤트는 Entity 내부에서 `apply()` 호출
- 커밋: conventional commits (feat/fix/test/refactor/chore)
- 작업 완료 시 reports/REPORT_<timestamp>.md 작성 필수

---

## 자주 쓰는 명령어
```bash
npm run build          # 타입 검사 + 빌드
npm run lint           # ESLint 검사
npm run test           # 단위 테스트
npm run test:e2e       # 통합 테스트
npm run test:cov       # 커버리지 리포트 (80% 미달 시 non-zero exit → 파이프라인 중단)
npm run test:cov:check # CI용: 80% 미달 시 즉시 실패
```

## 커버리지 미달 대응 절차
에이전트 C가 `npm run test:cov` 실행 후 미달이면:
1. 출력에서 `Uncovered Line #s` 컬럼 확인
2. 미달 파일별로 누락된 분기/라인을 테스트에 추가
3. `npm run test:cov` 재실행
4. 재실행 후에도 미달이면 `reports/coverage-gap.md` 에 미달 항목 기록 후 오케스트레이터에 보고

## 커버리지 제외 대상 (수집하지 않는 파일)
- `*.module.ts` — DI 설정만 있어 테스트 의미 없음
- `main.ts` — 부트스트랩 진입점
- `*.dto.ts`, `*.command.ts`, `*.query.ts`, `*.event.ts` — 순수 데이터 클래스
- `migrations/**` — DB 마이그레이션
