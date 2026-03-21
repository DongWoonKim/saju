#!/bin/bash
# 새 도메인 CQRS 뼈대 자동 생성
# 사용법: bash scripts/scaffold.sh order
DOMAIN=$1
D="src/${DOMAIN}"

if [[ -z "$DOMAIN" ]]; then
  echo "사용법: bash scripts/scaffold.sh <domain>"
  exit 1
fi

mkdir -p "$D"/{commands,queries,events,sagas}
PASCAL=$(echo "$DOMAIN" | sed -r 's/(^|-)([a-z])/\U\2/g')

# ── Entity ──────────────────────────────────────────────────
cat > "$D/${DOMAIN}.entity.ts" << EOF
import { AggregateRoot } from '@nestjs/cqrs';
import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { ${PASCAL}CreatedEvent } from './events/${DOMAIN}-created.event';

@Entity('${DOMAIN}s')
export class ${PASCAL} extends AggregateRoot {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  static create(name: string): ${PASCAL} {
    const entity = new ${PASCAL}();
    entity.name = name;
    entity.apply(new ${PASCAL}CreatedEvent(entity.id));
    return entity;
  }
}
EOF

# ── Create Command ───────────────────────────────────────────
cat > "$D/commands/create-${DOMAIN}.command.ts" << EOF
export class Create${PASCAL}Command {
  constructor(public readonly name: string) {}
}
EOF

cat > "$D/commands/create-${DOMAIN}.handler.ts" << EOF
import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ${PASCAL} } from '../${DOMAIN}.entity';
import { Create${PASCAL}Command } from './create-${DOMAIN}.command';

@CommandHandler(Create${PASCAL}Command)
export class Create${PASCAL}Handler implements ICommandHandler<Create${PASCAL}Command> {
  constructor(
    @InjectRepository(${PASCAL})
    private readonly repo: Repository<${PASCAL}>,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: Create${PASCAL}Command): Promise<${PASCAL}> {
    const entity = ${PASCAL}.create(command.name);
    const saved = await this.repo.save(entity);
    this.eventBus.publishAll(entity.getUncommittedEvents());
    return saved;
  }
}
EOF

# ── GetOne Query ─────────────────────────────────────────────
cat > "$D/queries/get-${DOMAIN}.query.ts" << EOF
export class Get${PASCAL}Query {
  constructor(public readonly id: string) {}
}
EOF

cat > "$D/queries/get-${DOMAIN}.handler.ts" << EOF
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { ${PASCAL} } from '../${DOMAIN}.entity';
import { Get${PASCAL}Query } from './get-${DOMAIN}.query';

@QueryHandler(Get${PASCAL}Query)
export class Get${PASCAL}Handler implements IQueryHandler<Get${PASCAL}Query> {
  constructor(
    @InjectRepository(${PASCAL})
    private readonly repo: Repository<${PASCAL}>,
  ) {}

  async execute(query: Get${PASCAL}Query): Promise<${PASCAL}> {
    const entity = await this.repo.findOne({ where: { id: query.id } });
    if (!entity) throw new NotFoundException(\`${PASCAL} \${query.id} not found\`);
    return entity;
  }
}
EOF

# ── Domain Event ─────────────────────────────────────────────
cat > "$D/events/${DOMAIN}-created.event.ts" << EOF
export class ${PASCAL}CreatedEvent {
  constructor(public readonly id: string) {}
}
EOF

cat > "$D/events/${DOMAIN}-created.handler.ts" << EOF
import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { ${PASCAL}CreatedEvent } from './${DOMAIN}-created.event';

@EventsHandler(${PASCAL}CreatedEvent)
export class ${PASCAL}CreatedHandler implements IEventHandler<${PASCAL}CreatedEvent> {
  handle(event: ${PASCAL}CreatedEvent): void {
    // TODO: Read 모델(Redis) 동기화
    console.log(\`${PASCAL} created: \${event.id}\`);
  }
}
EOF

# ── Module ───────────────────────────────────────────────────
cat > "$D/${DOMAIN}.module.ts" << EOF
import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ${PASCAL} } from './${DOMAIN}.entity';
import { Create${PASCAL}Handler } from './commands/create-${DOMAIN}.handler';
import { Get${PASCAL}Handler } from './queries/get-${DOMAIN}.handler';
import { ${PASCAL}CreatedHandler } from './events/${DOMAIN}-created.handler';
import { ${PASCAL}Controller } from './${DOMAIN}.controller';

@Module({
  imports: [CqrsModule, TypeOrmModule.forFeature([${PASCAL}])],
  controllers: [${PASCAL}Controller],
  providers: [Create${PASCAL}Handler, Get${PASCAL}Handler, ${PASCAL}CreatedHandler],
})
export class ${PASCAL}Module {}
EOF

# ── Controller ───────────────────────────────────────────────
cat > "$D/${DOMAIN}.controller.ts" << EOF
import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { Create${PASCAL}Command } from './commands/create-${DOMAIN}.command';
import { Get${PASCAL}Query } from './queries/get-${DOMAIN}.query';

@Controller('${DOMAIN}s')
export class ${PASCAL}Controller {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post()
  create(@Body('name') name: string) {
    return this.commandBus.execute(new Create${PASCAL}Command(name));
  }

  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.queryBus.execute(new Get${PASCAL}Query(id));
  }
}
EOF

# ── Handler Spec ─────────────────────────────────────────────
cat > "$D/commands/create-${DOMAIN}.handler.spec.ts" << EOF
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { EventBus } from '@nestjs/cqrs';
import { ${PASCAL} } from '../${DOMAIN}.entity';
import { Create${PASCAL}Handler } from './create-${DOMAIN}.handler';
import { Create${PASCAL}Command } from './create-${DOMAIN}.command';

describe('Create${PASCAL}Handler', () => {
  let handler: Create${PASCAL}Handler;
  const mockRepo = { save: jest.fn() };
  const mockEventBus = { publishAll: jest.fn() };

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        Create${PASCAL}Handler,
        { provide: getRepositoryToken(${PASCAL}), useValue: mockRepo },
        { provide: EventBus, useValue: mockEventBus },
      ],
    }).compile();
    handler = module.get(Create${PASCAL}Handler);
  });

  it('should create and publish event', async () => {
    mockRepo.save.mockResolvedValue({ id: 'uuid-1', name: 'test' });
    const result = await handler.execute(new Create${PASCAL}Command('test'));
    expect(mockRepo.save).toHaveBeenCalled();
    expect(mockEventBus.publishAll).toHaveBeenCalled();
    expect(result.name).toBe('test');
  });
});
EOF

echo ""
echo "✅ ${PASCAL} 도메인 뼈대 생성 완료: $D"
echo ""
echo "생성된 파일:"
find "$D" -type f | sort
