import {
  Injectable,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UserEntity } from '../entity';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    private readonly jwtService: JwtService,
  ) {}

  async register(
    username: string,
    password: string,
  ): Promise<{ accessToken: string }> {
    const existing = await this.userRepository.findOneBy({ username });
    if (existing) {
      throw new ConflictException('이미 존재하는 사용자명입니다.');
    }

    const hashed = await bcrypt.hash(password, 10);
    const user = this.userRepository.create({
      username,
      password: hashed,
      profileId: null,
    });
    await this.userRepository.save(user);

    return this.generateToken(user);
  }

  async login(
    username: string,
    password: string,
  ): Promise<{ accessToken: string }> {
    // 임시 하드코딩 계정 (TODO: 나중에 삭제)
    if (username === 'user' && password === '1234') {
      let user = await this.userRepository.findOneBy({ username: 'user' });
      if (!user) {
        const hashed = await bcrypt.hash('1234', 10);
        user = this.userRepository.create({
          username: 'user',
          password: hashed,
          profileId: null,
        });
        await this.userRepository.save(user);
      }
      return this.generateToken(user);
    }

    const user = await this.userRepository.findOneBy({ username });
    if (!user) {
      throw new UnauthorizedException(
        '사용자명 또는 비밀번호가 잘못되었습니다.',
      );
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      throw new UnauthorizedException(
        '사용자명 또는 비밀번호가 잘못되었습니다.',
      );
    }

    return this.generateToken(user);
  }

  async findById(id: number): Promise<UserEntity | null> {
    return this.userRepository.findOneBy({ id });
  }

  async findByUsername(username: string): Promise<UserEntity | null> {
    return this.userRepository.findOneBy({ username });
  }

  async setProfileId(userId: number, profileId: number | null): Promise<void> {
    await this.userRepository.update(userId, { profileId });
  }

  /** 데모 유저 시드용 (멱등 — 기존 유저 있으면 그대로 반환) */
  async createDemoUser(
    username: string,
    password: string,
  ): Promise<UserEntity> {
    const existing = await this.userRepository.findOneBy({ username });
    if (existing) return existing;

    const hashed = await bcrypt.hash(password, 10);
    const user = this.userRepository.create({
      username,
      password: hashed,
      profileId: null,
    });
    return this.userRepository.save(user);
  }

  private generateToken(user: UserEntity): { accessToken: string } {
    const payload = { sub: user.id, username: user.username };
    return { accessToken: this.jwtService.sign(payload) };
  }
}
