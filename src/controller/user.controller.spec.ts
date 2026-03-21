import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, ForbiddenException } from '@nestjs/common';
import { ProfileController } from './user.controller';
import { ProfileService, CompatibilityService } from '../service';

describe('ProfileController', () => {
  let controller: ProfileController;
  let profileService: jest.Mocked<ProfileService>;
  let compatibilityService: jest.Mocked<CompatibilityService>;

  const mockReq = { user: { userId: 1 } };

  beforeEach(async () => {
    const mockProfileService = {
      create: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      updateProfileImage: jest.fn(),
    };

    const mockCompatibilityService = {
      getMatches: jest.fn(),
      calculateCompatibility: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProfileController],
      providers: [
        { provide: ProfileService, useValue: mockProfileService },
        { provide: CompatibilityService, useValue: mockCompatibilityService },
      ],
    }).compile();

    controller = module.get<ProfileController>(ProfileController);
    profileService = module.get(ProfileService);
    compatibilityService = module.get(CompatibilityService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should call profileService.create with body and userId from JWT', async () => {
      const body = { name: '홍길동', birthDate: '1990-01-15' } as any;
      const mockProfile = { id: 1, ...body, userId: 1 };
      profileService.create.mockResolvedValue(mockProfile);

      const result = await controller.create(body, mockReq as any);

      expect(profileService.create).toHaveBeenCalledWith(body, 1);
      expect(result).toBe(mockProfile);
    });
  });

  describe('findAll', () => {
    it('should call profileService.findAll and return all profiles', async () => {
      const mockProfiles = [
        { id: 1, name: '홍길동' },
        { id: 2, name: '김영희' },
      ];
      profileService.findAll.mockResolvedValue(mockProfiles as any);

      const result = await controller.findAll();

      expect(profileService.findAll).toHaveBeenCalled();
      expect(result).toBe(mockProfiles);
    });
  });

  describe('findOne', () => {
    it('should return profile when found', async () => {
      const mockProfile = { id: 1, name: '홍길동', userId: 1 };
      profileService.findOne.mockResolvedValue(mockProfile as any);

      const result = await controller.findOne(1);

      expect(profileService.findOne).toHaveBeenCalledWith(1);
      expect(result).toBe(mockProfile);
    });

    it('should throw NotFoundException when profile not found', async () => {
      profileService.findOne.mockResolvedValue(null);

      await expect(controller.findOne(999)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update profile when user is owner', async () => {
      const existingProfile = { id: 1, name: '홍길동', userId: 1 };
      const updateBody = { name: '홍길동 수정' } as any;
      const updatedProfile = { ...existingProfile, ...updateBody };

      profileService.findOne.mockResolvedValue(existingProfile as any);
      profileService.update.mockResolvedValue(updatedProfile as any);

      const result = await controller.update(1, updateBody, mockReq as any);

      expect(profileService.findOne).toHaveBeenCalledWith(1);
      expect(profileService.update).toHaveBeenCalledWith(1, updateBody, 1);
      expect(result).toBe(updatedProfile);
    });

    it('should throw NotFoundException when profile not found', async () => {
      profileService.findOne.mockResolvedValue(null);

      await expect(
        controller.update(999, {} as any, mockReq as any),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException when user is not owner', async () => {
      const existingProfile = { id: 1, name: '홍길동', userId: 2 };
      profileService.findOne.mockResolvedValue(existingProfile as any);

      await expect(
        controller.update(1, {} as any, mockReq as any),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw NotFoundException when update returns null', async () => {
      const existingProfile = { id: 1, name: '홍길동', userId: 1 };
      profileService.findOne.mockResolvedValue(existingProfile as any);
      profileService.update.mockResolvedValue(null);

      await expect(
        controller.update(1, {} as any, mockReq as any),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('delete', () => {
    it('should delete profile when user is owner', async () => {
      const existingProfile = { id: 1, name: '홍길동', userId: 1 };
      profileService.findOne.mockResolvedValue(existingProfile as any);
      profileService.delete.mockResolvedValue(true);

      const result = await controller.delete(1, mockReq as any);

      expect(profileService.findOne).toHaveBeenCalledWith(1);
      expect(profileService.delete).toHaveBeenCalledWith(1, 1);
      expect(result).toEqual({ success: true });
    });

    it('should throw NotFoundException when profile not found', async () => {
      profileService.findOne.mockResolvedValue(null);

      await expect(
        controller.delete(999, mockReq as any),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException when user is not owner', async () => {
      const existingProfile = { id: 1, name: '홍길동', userId: 2 };
      profileService.findOne.mockResolvedValue(existingProfile as any);

      await expect(
        controller.delete(1, mockReq as any),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('uploadImage', () => {
    const mockFile = {
      filename: 'profile-123456789-987654321.jpg',
      originalname: 'test.jpg',
      mimetype: 'image/jpeg',
    } as Express.Multer.File;

    it('should upload image and return updated profile', async () => {
      const existingProfile = { id: 1, name: '홍길동', userId: 1 };
      const updatedProfile = {
        ...existingProfile,
        profileImageUrl: '/uploads/profiles/profile-123456789-987654321.jpg',
      };

      profileService.findOne.mockResolvedValue(existingProfile as any);
      profileService.updateProfileImage.mockResolvedValue(updatedProfile as any);

      const result = await controller.uploadImage(1, mockFile, mockReq as any);

      expect(profileService.findOne).toHaveBeenCalledWith(1);
      expect(profileService.updateProfileImage).toHaveBeenCalledWith(
        1,
        '/uploads/profiles/profile-123456789-987654321.jpg',
      );
      expect(result).toBe(updatedProfile);
    });

    it('should throw NotFoundException when profile not found', async () => {
      profileService.findOne.mockResolvedValue(null);

      await expect(
        controller.uploadImage(999, mockFile, mockReq as any),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException when user is not owner', async () => {
      const existingProfile = { id: 1, name: '홍길동', userId: 2 };
      profileService.findOne.mockResolvedValue(existingProfile as any);

      await expect(
        controller.uploadImage(1, mockFile, mockReq as any),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('getMatches', () => {
    it('should get profile, get all profiles, and return matches', async () => {
      const profile = { id: 1, name: '홍길동' };
      const allProfiles = [
        { id: 1, name: '홍길동' },
        { id: 2, name: '김영희' },
      ];
      const matches = [{ profileId: 2, score: 85 }];

      profileService.findOne.mockResolvedValue(profile as any);
      profileService.findAll.mockResolvedValue(allProfiles as any);
      compatibilityService.getMatches.mockReturnValue(matches as any);

      const result = await controller.getMatches(1);

      expect(profileService.findOne).toHaveBeenCalledWith(1);
      expect(profileService.findAll).toHaveBeenCalled();
      expect(compatibilityService.getMatches).toHaveBeenCalledWith(profile, allProfiles);
      expect(result).toBe(matches);
    });

    it('should throw NotFoundException when profile not found', async () => {
      profileService.findOne.mockResolvedValue(null);

      await expect(controller.getMatches(999)).rejects.toThrow(NotFoundException);
    });
  });
});
