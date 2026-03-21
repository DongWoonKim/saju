import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateProfileRequest } from '../model';
import { ProfileEntity } from '../entity';
import { SajuService } from './saju.service';
import { AuthService } from '../auth/auth.service';

@Injectable()
export class ProfileService implements OnModuleInit {
  constructor(
    @InjectRepository(ProfileEntity)
    private readonly profileRepository: Repository<ProfileEntity>,
    private readonly sajuService: SajuService,
    private readonly authService: AuthService,
  ) {}

  async onModuleInit() {
    await this.seedDemoProfiles();
  }

  async findAll(): Promise<ProfileEntity[]> {
    return this.profileRepository.find();
  }

  async findOne(id: number): Promise<ProfileEntity | null> {
    const profile = await this.profileRepository.findOneBy({ id });
    if (profile) {
      // 항상 최신 사주 로직으로 재계산
      profile.saju = this.sajuService.calculate({
        name: profile.name,
        gender: profile.gender,
        birthDate: profile.birthDate,
        birthTime: profile.birthTime,
      });
    }
    return profile;
  }

  async findByUserId(userId: number): Promise<ProfileEntity | null> {
    return this.profileRepository.findOneBy({ userId });
  }

  async create(
    request: CreateProfileRequest,
    userId: number,
  ): Promise<ProfileEntity> {
    const saju = this.sajuService.calculate({
      name: request.name,
      gender: request.gender,
      birthDate: request.birthDate,
      birthTime: request.birthTime,
    });

    const profile = this.profileRepository.create({
      userId,
      name: request.name,
      gender: request.gender,
      birthDate: request.birthDate,
      birthTime: request.birthTime,
      bio: request.bio,
      interests: request.interests,
      saju,
    });

    const saved = await this.profileRepository.save(profile);
    await this.authService.setProfileId(userId, saved.id);
    return saved;
  }

  async update(
    id: number,
    request: CreateProfileRequest,
    userId: number,
  ): Promise<ProfileEntity | null> {
    const profile = await this.profileRepository.findOneBy({ id, userId });
    if (!profile) return null;

    const birthChanged =
      profile.birthDate !== request.birthDate ||
      profile.birthTime !== request.birthTime ||
      profile.gender !== request.gender ||
      profile.name !== request.name;

    profile.name = request.name;
    profile.gender = request.gender;
    profile.birthDate = request.birthDate;
    profile.birthTime = request.birthTime;
    profile.bio = request.bio;
    profile.interests = request.interests;

    if (birthChanged) {
      profile.saju = this.sajuService.calculate({
        name: request.name,
        gender: request.gender,
        birthDate: request.birthDate,
        birthTime: request.birthTime,
      });
    }

    return this.profileRepository.save(profile);
  }

  async updateProfileImage(
    id: number,
    imageUrl: string,
  ): Promise<ProfileEntity> {
    await this.profileRepository.update(id, { profileImageUrl: imageUrl });
    return this.profileRepository.findOneBy({ id });
  }

  async delete(id: number, userId: number): Promise<boolean> {
    const profile = await this.profileRepository.findOneBy({ id, userId });
    if (!profile) return false;

    await this.profileRepository.remove(profile);
    await this.authService.setProfileId(userId, null);
    return true;
  }

  private async seedDemoProfiles() {
    const count = await this.profileRepository.count();
    if (count > 0) return;

    const demos: {
      username: string;
      password: string;
      profile: CreateProfileRequest;
    }[] = [
      {
        username: 'demo1',
        password: 'demo1',
        profile: {
          name: '김서연',
          gender: 'female',
          birthDate: '1995-03-15',
          birthTime: '08:30',
          bio: '커피와 책을 사랑하는 디자이너입니다. 주말에는 카페 투어를 즐겨요.',
          interests: ['디자인', '독서', '카페투어', '여행'],
        },
      },
      {
        username: 'demo2',
        password: 'demo2',
        profile: {
          name: '이준혁',
          gender: 'male',
          birthDate: '1993-07-22',
          birthTime: '14:00',
          bio: '스타트업에서 개발자로 일하고 있어요. 운동과 요리를 좋아합니다.',
          interests: ['프로그래밍', '헬스', '요리', '등산'],
        },
      },
      {
        username: 'demo3',
        password: 'demo3',
        profile: {
          name: '박지은',
          gender: 'female',
          birthDate: '1996-11-08',
          birthTime: '22:15',
          bio: '마케터로 일하며 사진 찍는 걸 좋아해요. 강아지 집사입니다.',
          interests: ['마케팅', '사진', '반려동물', '맛집탐방'],
        },
      },
      {
        username: 'demo4',
        password: 'demo4',
        profile: {
          name: '최민수',
          gender: 'male',
          birthDate: '1991-10-09',
          birthTime: '16:23',
          bio: '음악과 영화를 사랑하는 기획자입니다. 기타 치는 걸 즐겨요.',
          interests: ['음악', '영화', '기타', '캠핑'],
        },
      },
      {
        username: 'demo5',
        password: 'demo5',
        profile: {
          name: '정하윤',
          gender: 'female',
          birthDate: '1994-05-20',
          birthTime: '06:45',
          bio: '요가 강사이자 건강식 매니아. 자연 속에서 힐링하는 걸 좋아해요.',
          interests: ['요가', '건강식', '명상', '트레킹'],
        },
      },
    ];

    for (const demo of demos) {
      const user = await this.authService.createDemoUser(
        demo.username,
        demo.password,
      );
      await this.create(demo.profile, user.id);
    }
  }
}
