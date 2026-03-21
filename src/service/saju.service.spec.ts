import { SajuService } from './saju.service';
import {
  Saju,
  SajuRequest,
  Pillar,
  YearlyFortune,
} from '../model/saju.model';

describe('SajuService', () => {
  let service: SajuService;

  beforeEach(() => {
    service = new SajuService();
  });

  // ===== Helper =====
  function makeRequest(overrides: Partial<SajuRequest> = {}): SajuRequest {
    return {
      name: '홍길동',
      birthDate: '1990-05-15',
      birthTime: '14:30',
      gender: 'male',
      ...overrides,
    } as SajuRequest;
  }

  // ================================================================
  // calculate()
  // ================================================================
  describe('calculate()', () => {
    it('should return a Saju object with all required top-level fields', () => {
      const result = service.calculate(makeRequest());

      expect(result).toBeDefined();
      expect(result).toBeInstanceOf(Saju);
      expect(result.name).toBe('홍길동');
      expect(result.birthDate).toBe('1990-05-15');
      expect(result.birthTime).toBe('14:30');
      expect(result.gender).toBe('male');
    });

    it('should have all four pillars populated', () => {
      const result = service.calculate(makeRequest());

      for (const pillarName of [
        'yearPillar',
        'monthPillar',
        'dayPillar',
        'timePillar',
      ] as const) {
        const pillar = result[pillarName];
        expect(pillar).toBeDefined();
        expect(pillar).toBeInstanceOf(Pillar);
        expect(pillar.천간).toBeTruthy();
        expect(pillar.지지).toBeTruthy();
        expect(pillar.천간한자).toBeTruthy();
        expect(pillar.지지한자).toBeTruthy();
        expect(pillar.오행).toBeTruthy();
        expect(pillar.오행).toContain('/');
      }
    });

    it('should compute correct 천간/지지 values for a known birthdate (1990-05-15)', () => {
      const result = service.calculate(makeRequest());

      // Year 1990: (1990-4)%10 = 6 => 경, (1990-4)%12 = 6 => 오
      expect(result.yearPillar.천간).toBe('경');
      expect(result.yearPillar.지지).toBe('오');
      expect(result.yearPillar.천간한자).toBe('庚');
      expect(result.yearPillar.지지한자).toBe('午');
    });

    it('should have valid 오행 format (X/Y) on each pillar', () => {
      const result = service.calculate(makeRequest());
      const validOheng = ['목', '화', '토', '금', '수'];

      for (const pillarName of [
        'yearPillar',
        'monthPillar',
        'dayPillar',
        'timePillar',
      ] as const) {
        const [cheongan, jiji] = result[pillarName].오행.split('/');
        expect(validOheng).toContain(cheongan);
        expect(validOheng).toContain(jiji);
      }
    });

    // --- interpretation fields ---
    it('should populate interpretation with dayMaster info', () => {
      const result = service.calculate(makeRequest());
      const dm = result.interpretation.dayMaster;

      expect(dm).toBeDefined();
      expect(dm.element).toBeTruthy();
      expect(dm.name).toBeTruthy();
      expect(dm.hanja).toBeTruthy();
      expect(dm.personality.length).toBeGreaterThan(0);
      expect(dm.strengths.length).toBeGreaterThan(0);
      expect(dm.weaknesses.length).toBeGreaterThan(0);
    });

    it('should populate fiveElements analysis with numeric counts', () => {
      const result = service.calculate(makeRequest());
      const fe = result.interpretation.fiveElements;

      expect(fe).toBeDefined();
      expect(typeof fe.wood).toBe('number');
      expect(typeof fe.fire).toBe('number');
      expect(typeof fe.earth).toBe('number');
      expect(typeof fe.metal).toBe('number');
      expect(typeof fe.water).toBe('number');
      // total of 8 heavenly+earthly elements
      expect(fe.wood + fe.fire + fe.earth + fe.metal + fe.water).toBe(8);
      expect(fe.dominant).toBeTruthy();
      expect(fe.balance).toBeTruthy();
    });

    it('should generate majorCycles with 8 entries', () => {
      const result = service.calculate(makeRequest());
      const cycles = result.interpretation.majorCycles;

      expect(cycles).toBeDefined();
      expect(cycles.length).toBe(8);

      for (const cycle of cycles) {
        expect(cycle.startAge).toBeDefined();
        expect(cycle.endAge).toBe(cycle.startAge + 9);
        expect(cycle.pillar).toBeDefined();
        expect(cycle.description).toBeTruthy();
        expect(cycle.rating).toBeTruthy();
        expect(cycle.career).toBeTruthy();
        expect(cycle.relationship).toBeTruthy();
        expect(cycle.health).toBeTruthy();
      }
    });

    it('should generate totalFortune with all fields', () => {
      const result = service.calculate(makeRequest());
      const tf = result.interpretation.totalFortune;

      expect(tf).toBeDefined();
      expect(tf.summary).toBeTruthy();
      expect(tf.lifePath).toBeTruthy();
      expect(tf.peakPeriods).toBeTruthy();
      expect(tf.cautionPeriods).toBeTruthy();
      expect(typeof tf.destinyNumber).toBe('number');
      expect(tf.destinyType).toBeTruthy();
      expect(tf.coreElement).toBeTruthy();
      expect(tf.avoidElement).toBeTruthy();
      expect(tf.wealth).toBeTruthy();
      expect(tf.love).toBeTruthy();
      expect(tf.careerPath).toBeTruthy();
      expect(tf.familyFortune).toBeTruthy();
    });

    it('should populate overall, career, relationship, health, advice strings', () => {
      const result = service.calculate(makeRequest());
      const interp = result.interpretation;

      expect(interp.overall.length).toBeGreaterThan(0);
      expect(interp.career).toBeTruthy();
      expect(interp.relationship).toBeTruthy();
      expect(interp.health).toBeTruthy();
      expect(interp.advice).toBeTruthy();
    });

    // --- gender tests ---
    it('should handle female gender', () => {
      const result = service.calculate(
        makeRequest({ gender: 'female', name: '김영희' }),
      );

      expect(result.gender).toBe('female');
      expect(result.name).toBe('김영희');
      // totalFortune should mention 여성
      expect(result.interpretation.totalFortune.summary).toContain('여성');
    });

    it('should produce different majorCycle directions for different genders (same birth info)', () => {
      const base = { birthDate: '1990-05-15', birthTime: '14:30', name: '테스트' };
      const male = service.calculate(makeRequest({ ...base, gender: 'male' }));
      const female = service.calculate(
        makeRequest({ ...base, gender: 'female' }),
      );

      // Same 4 pillars
      expect(male.yearPillar.천간).toBe(female.yearPillar.천간);
      expect(male.dayPillar.천간).toBe(female.dayPillar.천간);

      // Major cycles should differ (forward vs reverse or vice versa)
      const maleCycles = male.interpretation.majorCycles;
      const femaleCycles = female.interpretation.majorCycles;
      // At least the pillar 천간 of the first cycle should differ
      const sameCycle1 =
        maleCycles[0].pillar.천간 === femaleCycles[0].pillar.천간 &&
        maleCycles[0].pillar.지지 === femaleCycles[0].pillar.지지;
      expect(sameCycle1).toBe(false);
    });

    // --- edge cases ---
    it('should handle midnight birth (hour=0)', () => {
      const result = service.calculate(
        makeRequest({ birthTime: '00:00' }),
      );

      expect(result).toBeDefined();
      expect(result.timePillar).toBeDefined();
      expect(result.timePillar.지지).toBe('자'); // hour 0 → 자시
    });

    it('should handle hour=23 as 자시', () => {
      const result = service.calculate(
        makeRequest({ birthTime: '23:00' }),
      );

      expect(result.timePillar.지지).toBe('자');
    });

    it('should handle January 1st birthdate (year boundary)', () => {
      const result = service.calculate(
        makeRequest({ birthDate: '2000-01-01', birthTime: '12:00' }),
      );

      expect(result).toBeDefined();
      expect(result.yearPillar).toBeDefined();
      expect(result.monthPillar).toBeDefined();
    });

    it('should handle December 31st birthdate', () => {
      const result = service.calculate(
        makeRequest({ birthDate: '1985-12-31', birthTime: '06:00' }),
      );

      expect(result).toBeDefined();
      expect(result.yearPillar).toBeDefined();
    });

    it('should handle various birth hours correctly for 지지 mapping', () => {
      const hourToJiji: [number, string][] = [
        [0, '자'],
        [1, '축'],
        [3, '인'],
        [5, '묘'],
        [7, '진'],
        [9, '사'],
        [11, '오'],
        [13, '미'],
        [15, '신'],
        [17, '유'],
        [19, '술'],
        [21, '해'],
        [23, '자'],
      ];

      for (const [hour, expectedJiji] of hourToJiji) {
        const timeStr = `${String(hour).padStart(2, '0')}:00`;
        const result = service.calculate(
          makeRequest({ birthTime: timeStr }),
        );
        expect(result.timePillar.지지).toBe(expectedJiji);
      }
    });

    it('should calculate different results for different birth dates', () => {
      const r1 = service.calculate(
        makeRequest({ birthDate: '1980-03-20' }),
      );
      const r2 = service.calculate(
        makeRequest({ birthDate: '1995-11-08' }),
      );

      // Day pillars should differ for different dates
      expect(
        r1.dayPillar.천간 === r2.dayPillar.천간 &&
          r1.dayPillar.지지 === r2.dayPillar.지지,
      ).toBe(false);
    });

    it('should produce consistent results for the same input', () => {
      const req = makeRequest();
      const r1 = service.calculate(req);
      const r2 = service.calculate(req);

      expect(r1.yearPillar.천간).toBe(r2.yearPillar.천간);
      expect(r1.monthPillar.천간).toBe(r2.monthPillar.천간);
      expect(r1.dayPillar.천간).toBe(r2.dayPillar.천간);
      expect(r1.timePillar.천간).toBe(r2.timePillar.천간);
    });

    it('should default gender to male when not provided', () => {
      const req = { name: 'test', birthDate: '1990-01-01', birthTime: '12:00' } as SajuRequest;
      const result = service.calculate(req);
      expect(result.gender).toBe('male');
    });

    it('should handle leap year date (Feb 29)', () => {
      const result = service.calculate(
        makeRequest({ birthDate: '2000-02-29', birthTime: '10:00' }),
      );

      expect(result).toBeDefined();
      expect(result.dayPillar.천간).toBeTruthy();
    });

    it('should produce destinyNumber between 0 and 100', () => {
      const dates = [
        '1970-06-15',
        '1985-01-01',
        '1990-05-15',
        '2000-12-31',
        '2010-08-20',
      ];

      for (const date of dates) {
        const result = service.calculate(makeRequest({ birthDate: date }));
        const dn = result.interpretation.totalFortune.destinyNumber;
        expect(dn).toBeGreaterThanOrEqual(0);
        expect(dn).toBeLessThanOrEqual(100);
      }
    });

    it('should set destinyType to 신강 or 신약', () => {
      const result = service.calculate(makeRequest());
      const dt = result.interpretation.totalFortune.destinyType;
      expect(['신강(身强)', '신약(身弱)']).toContain(dt);
    });
  });

  // ================================================================
  // calculateYearlyFortune()
  // ================================================================
  describe('calculateYearlyFortune()', () => {
    let saju: Saju;

    beforeEach(() => {
      saju = service.calculate(makeRequest());
    });

    it('should return a YearlyFortune object with proper structure', () => {
      const fortune = service.calculateYearlyFortune(saju, 2025);

      expect(fortune).toBeDefined();
      expect(fortune).toBeInstanceOf(YearlyFortune);
      expect(fortune.year).toBe(2025);
    });

    it('should have all required string fields populated', () => {
      const fortune = service.calculateYearlyFortune(saju, 2025);

      expect(fortune.summary).toBeTruthy();
      expect(fortune.overall).toBeTruthy();
      expect(fortune.wealth).toBeTruthy();
      expect(fortune.love).toBeTruthy();
      expect(fortune.career).toBeTruthy();
      expect(fortune.business).toBeTruthy();
      expect(fortune.health).toBeTruthy();
      expect(fortune.advice).toBeTruthy();
    });

    it('should have yearPillar as a valid Pillar', () => {
      const fortune = service.calculateYearlyFortune(saju, 2025);

      expect(fortune.yearPillar).toBeDefined();
      expect(fortune.yearPillar.천간).toBeTruthy();
      expect(fortune.yearPillar.지지).toBeTruthy();
      expect(fortune.yearPillar.천간한자).toBeTruthy();
      expect(fortune.yearPillar.지지한자).toBeTruthy();
      expect(fortune.yearPillar.오행).toContain('/');
    });

    it('should have luckyColor, luckyNumber, and luckyDirection', () => {
      const fortune = service.calculateYearlyFortune(saju, 2025);

      expect(fortune.luckyColor).toBeTruthy();
      expect(typeof fortune.luckyNumber).toBe('number');
      expect(fortune.luckyNumber).toBeGreaterThanOrEqual(1);
      expect(fortune.luckyNumber).toBeLessThanOrEqual(9);
      expect(fortune.luckyDirection).toBeTruthy();
    });

    it('should generate 12 monthly highlights', () => {
      const fortune = service.calculateYearlyFortune(saju, 2025);

      expect(fortune.monthlyHighlight).toBeDefined();
      expect(fortune.monthlyHighlight.length).toBe(12);

      for (let i = 0; i < 12; i++) {
        expect(fortune.monthlyHighlight[i].month).toBe(i + 1);
        expect(fortune.monthlyHighlight[i].description).toBeTruthy();
      }
    });

    it('should produce different results for different years', () => {
      const f2024 = service.calculateYearlyFortune(saju, 2024);
      const f2025 = service.calculateYearlyFortune(saju, 2025);

      expect(f2024.yearPillar.천간).not.toBe(f2025.yearPillar.천간);
      expect(f2024.year).toBe(2024);
      expect(f2025.year).toBe(2025);
    });

    it('should work with a female saju', () => {
      const femaleSaju = service.calculate(
        makeRequest({ gender: 'female', name: '김영희' }),
      );
      const fortune = service.calculateYearlyFortune(femaleSaju, 2025);

      expect(fortune).toBeDefined();
      expect(fortune.summary).toBeTruthy();
      expect(fortune.monthlyHighlight.length).toBe(12);
    });

    it('should calculate correct year pillar for known year (2024 = 갑진)', () => {
      const fortune = service.calculateYearlyFortune(saju, 2024);
      // 2024: (2024-4)%10 = 0 => 갑, (2024-4)%12 = 4 => 진
      expect(fortune.yearPillar.천간).toBe('갑');
      expect(fortune.yearPillar.지지).toBe('진');
    });

    it('should handle far future year', () => {
      const fortune = service.calculateYearlyFortune(saju, 2050);
      expect(fortune).toBeDefined();
      expect(fortune.year).toBe(2050);
      expect(fortune.summary).toBeTruthy();
    });

    it('should handle past year', () => {
      const fortune = service.calculateYearlyFortune(saju, 2000);
      expect(fortune).toBeDefined();
      expect(fortune.year).toBe(2000);
    });
  });
});
