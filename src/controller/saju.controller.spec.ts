import { Test, TestingModule } from '@nestjs/testing';
import { SajuController } from './saju.controller';
import { SajuService } from '../service/saju.service';
import { Saju, SajuRequest, YearlyFortune } from '../model/saju.model';

describe('SajuController', () => {
  let controller: SajuController;
  let sajuService: jest.Mocked<SajuService>;

  beforeEach(async () => {
    const mockSajuService = {
      calculate: jest.fn(),
      calculateYearlyFortune: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [SajuController],
      providers: [
        { provide: SajuService, useValue: mockSajuService },
      ],
    }).compile();

    controller = module.get<SajuController>(SajuController);
    sajuService = module.get(SajuService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('calculate', () => {
    it('should call sajuService.calculate and return result', () => {
      const request: SajuRequest = {
        name: '홍길동',
        birthDate: '1990-01-15',
        birthTime: '14:30',
        gender: 'male',
      };

      const mockSaju = {
        name: '홍길동',
        birthDate: '1990-01-15',
        birthTime: '14:30',
        gender: 'male',
      } as Saju;

      sajuService.calculate.mockReturnValue(mockSaju);

      const result = controller.calculate(request);

      expect(sajuService.calculate).toHaveBeenCalledWith(request);
      expect(result).toBe(mockSaju);
    });
  });

  describe('yearlyFortune', () => {
    it('should call sajuService.calculateYearlyFortune with provided year', () => {
      const mockSaju = { name: '홍길동' } as Saju;
      const mockFortune = { year: 2025, summary: '좋은 해' } as YearlyFortune;

      sajuService.calculateYearlyFortune.mockReturnValue(mockFortune);

      const result = controller.yearlyFortune({ saju: mockSaju, year: 2025 });

      expect(sajuService.calculateYearlyFortune).toHaveBeenCalledWith(mockSaju, 2025);
      expect(result).toBe(mockFortune);
    });

    it('should use current year when body.year is falsy', () => {
      const mockSaju = { name: '홍길동' } as Saju;
      const mockFortune = { year: new Date().getFullYear() } as YearlyFortune;
      const currentYear = new Date().getFullYear();

      sajuService.calculateYearlyFortune.mockReturnValue(mockFortune);

      const result = controller.yearlyFortune({ saju: mockSaju, year: 0 });

      expect(sajuService.calculateYearlyFortune).toHaveBeenCalledWith(mockSaju, currentYear);
      expect(result).toBe(mockFortune);
    });

    it('should use current year when body.year is undefined', () => {
      const mockSaju = { name: '홍길동' } as Saju;
      const mockFortune = { year: new Date().getFullYear() } as YearlyFortune;
      const currentYear = new Date().getFullYear();

      sajuService.calculateYearlyFortune.mockReturnValue(mockFortune);

      const result = controller.yearlyFortune({ saju: mockSaju, year: undefined });

      expect(sajuService.calculateYearlyFortune).toHaveBeenCalledWith(mockSaju, currentYear);
      expect(result).toBe(mockFortune);
    });
  });
});
