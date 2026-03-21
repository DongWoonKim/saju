import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { CompatibilityController } from './compatibility.controller';
import { ProfileService, CompatibilityService } from '../service';

describe('CompatibilityController', () => {
  let controller: CompatibilityController;
  let profileService: jest.Mocked<ProfileService>;
  let compatibilityService: jest.Mocked<CompatibilityService>;

  beforeEach(async () => {
    const mockProfileService = {
      findOne: jest.fn(),
    };

    const mockCompatibilityService = {
      calculateCompatibility: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [CompatibilityController],
      providers: [
        { provide: ProfileService, useValue: mockProfileService },
        { provide: CompatibilityService, useValue: mockCompatibilityService },
      ],
    }).compile();

    controller = module.get<CompatibilityController>(CompatibilityController);
    profileService = module.get(ProfileService);
    compatibilityService = module.get(CompatibilityService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getCompatibility', () => {
    it('should find both profiles and calculate compatibility', async () => {
      const profile1 = { id: 1, name: '홍길동' };
      const profile2 = { id: 2, name: '김영희' };
      const compatibilityResult = { score: 85, description: '좋은 궁합' };

      profileService.findOne
        .mockResolvedValueOnce(profile1 as any)
        .mockResolvedValueOnce(profile2 as any);
      compatibilityService.calculateCompatibility.mockReturnValue(compatibilityResult as any);

      const result = await controller.getCompatibility(1, 2);

      expect(profileService.findOne).toHaveBeenCalledWith(1);
      expect(profileService.findOne).toHaveBeenCalledWith(2);
      expect(compatibilityService.calculateCompatibility).toHaveBeenCalledWith(profile1, profile2);
      expect(result).toBe(compatibilityResult);
    });

    it('should throw NotFoundException when first profile not found', async () => {
      profileService.findOne
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({ id: 2, name: '김영희' } as any);

      await expect(controller.getCompatibility(999, 2)).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException when second profile not found', async () => {
      profileService.findOne
        .mockResolvedValueOnce({ id: 1, name: '홍길동' } as any)
        .mockResolvedValueOnce(null);

      await expect(controller.getCompatibility(1, 999)).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException when both profiles not found', async () => {
      profileService.findOne
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(null);

      await expect(controller.getCompatibility(999, 888)).rejects.toThrow(NotFoundException);
    });
  });
});
