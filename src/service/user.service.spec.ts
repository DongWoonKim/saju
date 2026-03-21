import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProfileService } from './user.service';
import { SajuService } from './saju.service';
import { AuthService } from '../auth/auth.service';
import { ProfileEntity } from '../entity/profile.entity';
import { Saju } from '../model/saju.model';

describe('ProfileService', () => {
  let service: ProfileService;
  let profileRepository: jest.Mocked<Partial<Repository<ProfileEntity>>>;
  let sajuService: { calculate: jest.Mock };
  let authService: {
    setProfileId: jest.Mock;
    createDemoUser: jest.Mock;
  };

  const mockSaju: Partial<Saju> = {
    name: '테스트',
    birthDate: '1995-03-15',
    birthTime: '08:30',
    gender: 'female',
    yearPillar: { 천간: '을', 지지: '해', 천간한자: '乙', 지지한자: '亥', 오행: '목' },
    monthPillar: { 천간: '기', 지지: '묘', 천간한자: '己', 지지한자: '卯', 오행: '토' },
    dayPillar: { 천간: '갑', 지지: '자', 천간한자: '甲', 지지한자: '子', 오행: '목' },
    timePillar: { 천간: '병', 지지: '진', 천간한자: '丙', 지지한자: '辰', 오행: '화' },
  };

  const mockProfile: Partial<ProfileEntity> = {
    id: 1,
    userId: 10,
    name: '김서연',
    gender: 'female',
    birthDate: '1995-03-15',
    birthTime: '08:30',
    bio: '테스트 bio',
    interests: ['독서'],
    saju: mockSaju as Saju,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    profileRepository = {
      find: jest.fn(),
      findOneBy: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      remove: jest.fn(),
      count: jest.fn(),
      update: jest.fn(),
    };

    sajuService = {
      calculate: jest.fn().mockReturnValue(mockSaju),
    };

    authService = {
      setProfileId: jest.fn().mockResolvedValue(undefined),
      createDemoUser: jest.fn().mockResolvedValue({ id: 1, username: 'demo1' }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProfileService,
        { provide: getRepositoryToken(ProfileEntity), useValue: profileRepository },
        { provide: SajuService, useValue: sajuService },
        { provide: AuthService, useValue: authService },
      ],
    }).compile();

    service = module.get<ProfileService>(ProfileService);
  });

  describe('findAll', () => {
    it('should return all profiles', async () => {
      const profiles = [mockProfile as ProfileEntity];
      profileRepository.find!.mockResolvedValue(profiles);

      const result = await service.findAll();

      expect(result).toEqual(profiles);
      expect(profileRepository.find).toHaveBeenCalledTimes(1);
    });

    it('should return empty array when no profiles exist', async () => {
      profileRepository.find!.mockResolvedValue([]);

      const result = await service.findAll();

      expect(result).toEqual([]);
    });
  });

  describe('findOne', () => {
    it('should return profile with recalculated saju', async () => {
      profileRepository.findOneBy!.mockResolvedValue({ ...mockProfile } as ProfileEntity);

      const result = await service.findOne(1);

      expect(result).toBeTruthy();
      expect(result!.saju).toEqual(mockSaju);
      expect(sajuService.calculate).toHaveBeenCalledWith({
        name: mockProfile.name,
        gender: mockProfile.gender,
        birthDate: mockProfile.birthDate,
        birthTime: mockProfile.birthTime,
      });
    });

    it('should return null if profile not found', async () => {
      profileRepository.findOneBy!.mockResolvedValue(null);

      const result = await service.findOne(999);

      expect(result).toBeNull();
      expect(sajuService.calculate).not.toHaveBeenCalled();
    });
  });

  describe('findByUserId', () => {
    it('should delegate to repository findOneBy with userId', async () => {
      profileRepository.findOneBy!.mockResolvedValue(mockProfile as ProfileEntity);

      const result = await service.findByUserId(10);

      expect(result).toEqual(mockProfile);
      expect(profileRepository.findOneBy).toHaveBeenCalledWith({ userId: 10 });
    });

    it('should return null if no profile for userId', async () => {
      profileRepository.findOneBy!.mockResolvedValue(null);

      const result = await service.findByUserId(999);

      expect(result).toBeNull();
    });
  });

  describe('create', () => {
    const createRequest = {
      name: '김서연',
      gender: 'female' as const,
      birthDate: '1995-03-15',
      birthTime: '08:30',
      bio: '테스트 bio',
      interests: ['독서'],
    };

    it('should create profile with saju and call authService.setProfileId', async () => {
      const createdEntity = { ...mockProfile, id: undefined } as ProfileEntity;
      const savedEntity = { ...mockProfile, id: 5 } as ProfileEntity;

      profileRepository.create!.mockReturnValue(createdEntity);
      profileRepository.save!.mockResolvedValue(savedEntity);

      const result = await service.create(createRequest, 10);

      expect(result).toEqual(savedEntity);
      expect(sajuService.calculate).toHaveBeenCalledWith({
        name: createRequest.name,
        gender: createRequest.gender,
        birthDate: createRequest.birthDate,
        birthTime: createRequest.birthTime,
      });
      expect(profileRepository.create).toHaveBeenCalledWith({
        userId: 10,
        name: createRequest.name,
        gender: createRequest.gender,
        birthDate: createRequest.birthDate,
        birthTime: createRequest.birthTime,
        bio: createRequest.bio,
        interests: createRequest.interests,
        saju: mockSaju,
      });
      expect(profileRepository.save).toHaveBeenCalledWith(createdEntity);
      expect(authService.setProfileId).toHaveBeenCalledWith(10, 5);
    });
  });

  describe('update', () => {
    const updateRequest = {
      name: '김서연 수정',
      gender: 'female' as const,
      birthDate: '1995-03-15',
      birthTime: '08:30',
      bio: '수정된 bio',
      interests: ['독서', '여행'],
    };

    it('should return null if profile not found', async () => {
      profileRepository.findOneBy!.mockResolvedValue(null);

      const result = await service.update(999, updateRequest, 10);

      expect(result).toBeNull();
    });

    it('should update profile and recalculate saju when birth data changed', async () => {
      const existingProfile = { ...mockProfile } as ProfileEntity;
      const savedProfile = { ...mockProfile, name: '김서연 수정' } as ProfileEntity;

      profileRepository.findOneBy!.mockResolvedValue(existingProfile);
      profileRepository.save!.mockResolvedValue(savedProfile);

      // name differs from existing, so birthChanged = true
      const result = await service.update(1, updateRequest, 10);

      expect(result).toEqual(savedProfile);
      expect(sajuService.calculate).toHaveBeenCalled();
      expect(profileRepository.save).toHaveBeenCalled();
    });

    it('should update profile without recalculating saju when birth data unchanged', async () => {
      const existingProfile = { ...mockProfile } as ProfileEntity;
      const noChangeRequest = {
        name: mockProfile.name!,
        gender: mockProfile.gender!,
        birthDate: mockProfile.birthDate!,
        birthTime: mockProfile.birthTime!,
        bio: '새로운 bio만 변경',
        interests: ['새 관심사'],
      };

      profileRepository.findOneBy!.mockResolvedValue(existingProfile);
      profileRepository.save!.mockResolvedValue({ ...existingProfile, bio: '새로운 bio만 변경' } as ProfileEntity);

      await service.update(1, noChangeRequest, 10);

      expect(sajuService.calculate).not.toHaveBeenCalled();
    });
  });

  describe('updateProfileImage', () => {
    it('should update profileImageUrl and return updated profile', async () => {
      const updatedProfile = {
        ...mockProfile,
        profileImageUrl: '/uploads/profiles/profile-123.jpg',
      } as ProfileEntity;

      (profileRepository.update as jest.Mock).mockResolvedValue({ affected: 1 });
      profileRepository.findOneBy!.mockResolvedValue(updatedProfile);

      const result = await service.updateProfileImage(
        1,
        '/uploads/profiles/profile-123.jpg',
      );

      expect(profileRepository.update).toHaveBeenCalledWith(1, {
        profileImageUrl: '/uploads/profiles/profile-123.jpg',
      });
      expect(profileRepository.findOneBy).toHaveBeenCalledWith({ id: 1 });
      expect(result).toEqual(updatedProfile);
      expect(result.profileImageUrl).toBe('/uploads/profiles/profile-123.jpg');
    });
  });

  describe('delete', () => {
    it('should delete profile and call authService.setProfileId with null', async () => {
      profileRepository.findOneBy!.mockResolvedValue(mockProfile as ProfileEntity);
      profileRepository.remove!.mockResolvedValue(mockProfile as ProfileEntity);

      const result = await service.delete(1, 10);

      expect(result).toBe(true);
      expect(profileRepository.remove).toHaveBeenCalledWith(mockProfile);
      expect(authService.setProfileId).toHaveBeenCalledWith(10, null);
    });

    it('should return false if profile not found', async () => {
      profileRepository.findOneBy!.mockResolvedValue(null);

      const result = await service.delete(999, 10);

      expect(result).toBe(false);
      expect(profileRepository.remove).not.toHaveBeenCalled();
      expect(authService.setProfileId).not.toHaveBeenCalled();
    });
  });

  describe('onModuleInit / seedDemoProfiles', () => {
    it('should seed demo profiles when count is 0', async () => {
      profileRepository.count!.mockResolvedValue(0);
      const savedEntity = { ...mockProfile, id: 1 } as ProfileEntity;
      profileRepository.create!.mockReturnValue(savedEntity);
      profileRepository.save!.mockResolvedValue(savedEntity);
      authService.createDemoUser.mockResolvedValue({ id: 1, username: 'demo1' });

      await service.onModuleInit();

      expect(profileRepository.count).toHaveBeenCalled();
      expect(authService.createDemoUser).toHaveBeenCalledTimes(5);
      expect(profileRepository.save).toHaveBeenCalledTimes(5);
    });

    it('should not seed demo profiles when count > 0', async () => {
      profileRepository.count!.mockResolvedValue(3);

      await service.onModuleInit();

      expect(profileRepository.count).toHaveBeenCalled();
      expect(authService.createDemoUser).not.toHaveBeenCalled();
      expect(profileRepository.save).not.toHaveBeenCalled();
    });
  });
});
