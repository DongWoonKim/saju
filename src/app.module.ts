import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ServeStaticModule } from '@nestjs/serve-static';
import { JwtModule } from '@nestjs/jwt';
import { join } from 'path';
import {
  ProfileController,
  SajuController,
  CompatibilityController,
  DateRequestController,
  NotificationController,
} from './controller';
import {
  ProfileService,
  SajuService,
  CompatibilityService,
  DateRequestService,
  NotificationService,
} from './service';
import { AuthModule } from './auth';
import {
  UserEntity,
  ProfileEntity,
  DateRequestEntity,
  NotificationEntity,
} from './entity';
import { NotificationGateway } from './gateway/notification.gateway';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mysql' as const,
        host: config.get<string>('DB_HOST', 'localhost'),
        port: config.get<number>('DB_PORT', 3306),
        username: config.get<string>('DB_USERNAME', 'root'),
        password: config.get<string>('DB_PASSWORD', ''),
        database: config.get<string>('DB_DATABASE', 'saju_dating'),
        entities: [
          UserEntity,
          ProfileEntity,
          DateRequestEntity,
          NotificationEntity,
        ],
        synchronize: true,
        charset: 'utf8mb4',
      }),
    }),
    TypeOrmModule.forFeature([
      ProfileEntity,
      DateRequestEntity,
      NotificationEntity,
    ]),
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'public'),
      exclude: ['/api{*path}'],
    }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET', 'saju-yeonbun-secret-key'),
        signOptions: { expiresIn: '24h' },
      }),
    }),
    AuthModule,
  ],
  controllers: [
    ProfileController,
    SajuController,
    CompatibilityController,
    DateRequestController,
    NotificationController,
  ],
  providers: [
    ProfileService,
    SajuService,
    CompatibilityService,
    DateRequestService,
    NotificationService,
    NotificationGateway,
  ],
})
export class AppModule {}
