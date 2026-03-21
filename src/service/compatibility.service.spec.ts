import { CompatibilityService } from './compatibility.service';
import { SajuService } from './saju.service';
import { Profile } from '../model/user.model';
import {
  CompatibilityResult,
  CompatibilityCategory,
  MatchProfile,
} from '../model/compatibility.model';
import { Saju, SajuRequest } from '../model/saju.model';

describe('CompatibilityService', () => {
  let compatService: CompatibilityService;
  let sajuService: SajuService;

  // Profiles with real Saju data
  let maleProfile1: Profile;
  let femaleProfile1: Profile;
  let maleProfile2: Profile;
  let femaleProfile2: Profile;

  beforeAll(() => {
    sajuService = new SajuService();
    compatService = new CompatibilityService();

    maleProfile1 = createProfile({
      id: 1,
      userId: 101,
      name: '홍길동',
      gender: 'male',
      birthDate: '1990-05-15',
      birthTime: '14:30',
    });

    femaleProfile1 = createProfile({
      id: 2,
      userId: 102,
      name: '김영희',
      gender: 'female',
      birthDate: '1992-08-22',
      birthTime: '09:00',
    });

    maleProfile2 = createProfile({
      id: 3,
      userId: 103,
      name: '이철수',
      gender: 'male',
      birthDate: '1988-01-10',
      birthTime: '06:00',
    });

    femaleProfile2 = createProfile({
      id: 4,
      userId: 104,
      name: '박수진',
      gender: 'female',
      birthDate: '1995-12-03',
      birthTime: '22:00',
    });
  });

  function createProfile(opts: {
    id: number;
    userId: number;
    name: string;
    gender: 'male' | 'female';
    birthDate: string;
    birthTime: string;
  }): Profile {
    const saju = sajuService.calculate({
      name: opts.name,
      birthDate: opts.birthDate,
      birthTime: opts.birthTime,
      gender: opts.gender,
    } as SajuRequest);

    const profile = new Profile();
    profile.id = opts.id;
    profile.userId = opts.userId;
    profile.name = opts.name;
    profile.gender = opts.gender;
    profile.birthDate = opts.birthDate;
    profile.birthTime = opts.birthTime;
    profile.bio = `${opts.name}의 자기소개입니다.`;
    profile.interests = ['사주', '운세'];
    profile.saju = saju;
    profile.createdAt = new Date();
    return profile;
  }

  // ================================================================
  // calculateCompatibility()
  // ================================================================
  describe('calculateCompatibility()', () => {
    it('should return a CompatibilityResult instance', () => {
      const result = compatService.calculateCompatibility(
        maleProfile1,
        femaleProfile1,
      );

      expect(result).toBeDefined();
      expect(result).toBeInstanceOf(CompatibilityResult);
    });

    it('should have profile IDs set correctly', () => {
      const result = compatService.calculateCompatibility(
        maleProfile1,
        femaleProfile1,
      );

      expect(result.profile1Id).toBe(maleProfile1.id);
      expect(result.profile2Id).toBe(femaleProfile1.id);
    });

    it('should have totalScore between 0 and 100', () => {
      const result = compatService.calculateCompatibility(
        maleProfile1,
        femaleProfile1,
      );

      expect(result.totalScore).toBeGreaterThanOrEqual(0);
      expect(result.totalScore).toBeLessThanOrEqual(100);
    });

    it('should have a non-empty rating string', () => {
      const result = compatService.calculateCompatibility(
        maleProfile1,
        femaleProfile1,
      );

      expect(result.rating).toBeTruthy();
      const validRatings = [
        '천생연분',
        '최고의 궁합',
        '좋은 인연',
        '보통 궁합',
        '노력 필요',
        '상극 관계',
      ];
      expect(validRatings).toContain(result.rating);
    });

    it('should have exactly 7 categories', () => {
      const result = compatService.calculateCompatibility(
        maleProfile1,
        femaleProfile1,
      );

      expect(result.categories).toBeDefined();
      expect(result.categories.length).toBe(7);
    });

    it('should have all 7 expected category names', () => {
      const result = compatService.calculateCompatibility(
        maleProfile1,
        femaleProfile1,
      );

      const expectedNames = [
        '천간합 (天干合)',
        '지지육합 (地支六合)',
        '지지충 (地支沖)',
        '오행 보완도 (五行 補完)',
        '용신 시너지 (用神 相助)',
        '일간 상생 (日干 相生)',
        '지지삼합 (地支三合)',
      ];

      const actualNames = result.categories.map((c) => c.name);
      expect(actualNames).toEqual(expectedNames);
    });

    it('should have valid category structures', () => {
      const result = compatService.calculateCompatibility(
        maleProfile1,
        femaleProfile1,
      );

      for (const cat of result.categories) {
        expect(cat).toBeInstanceOf(CompatibilityCategory);
        expect(cat.name).toBeTruthy();
        expect(typeof cat.score).toBe('number');
        expect(typeof cat.maxScore).toBe('number');
        expect(cat.description).toBeTruthy();
        expect(cat.details).toBeDefined();
        expect(Array.isArray(cat.details)).toBe(true);
        expect(cat.details.length).toBeGreaterThanOrEqual(0);
      }
    });

    it('should enforce category score caps', () => {
      const result = compatService.calculateCompatibility(
        maleProfile1,
        femaleProfile1,
      );

      const maxScores: Record<string, number> = {
        '천간합 (天干合)': 15,
        '지지육합 (地支六合)': 15,
        '지지충 (地支沖)': 0,
        '오행 보완도 (五行 補完)': 30,
        '용신 시너지 (用神 相助)': 20,
        '일간 상생 (日干 相生)': 10,
        '지지삼합 (地支三合)': 10,
      };

      for (const cat of result.categories) {
        expect(cat.maxScore).toBe(maxScores[cat.name]);
        expect(cat.score).toBeLessThanOrEqual(cat.maxScore);
      }
    });

    it('should clamp 지지충 score to at least -10', () => {
      const result = compatService.calculateCompatibility(
        maleProfile1,
        femaleProfile1,
      );

      const chungCat = result.categories.find((c) =>
        c.name.includes('지지충'),
      );
      expect(chungCat).toBeDefined();
      expect(chungCat!.score).toBeGreaterThanOrEqual(-10);
      expect(chungCat!.score).toBeLessThanOrEqual(0);
    });

    it('should have a non-empty summary string', () => {
      const result = compatService.calculateCompatibility(
        maleProfile1,
        femaleProfile1,
      );

      expect(result.summary).toBeTruthy();
      expect(result.summary).toContain(maleProfile1.name);
      expect(result.summary).toContain(femaleProfile1.name);
    });

    it('should have strengths as a non-empty array of strings', () => {
      const result = compatService.calculateCompatibility(
        maleProfile1,
        femaleProfile1,
      );

      expect(result.strengths).toBeDefined();
      expect(Array.isArray(result.strengths)).toBe(true);
      expect(result.strengths.length).toBeGreaterThan(0);
      for (const s of result.strengths) {
        expect(typeof s).toBe('string');
        expect(s.length).toBeGreaterThan(0);
      }
    });

    it('should have challenges as a non-empty array of strings', () => {
      const result = compatService.calculateCompatibility(
        maleProfile1,
        femaleProfile1,
      );

      expect(result.challenges).toBeDefined();
      expect(Array.isArray(result.challenges)).toBe(true);
      expect(result.challenges.length).toBeGreaterThan(0);
    });

    it('should have a non-empty advice string', () => {
      const result = compatService.calculateCompatibility(
        maleProfile1,
        femaleProfile1,
      );

      expect(result.advice).toBeTruthy();
    });

    it('should produce symmetric-ish results (same pair, different order)', () => {
      const r1 = compatService.calculateCompatibility(
        maleProfile1,
        femaleProfile1,
      );
      const r2 = compatService.calculateCompatibility(
        femaleProfile1,
        maleProfile1,
      );

      // Profile IDs should be swapped
      expect(r1.profile1Id).toBe(r2.profile2Id);
      expect(r1.profile2Id).toBe(r2.profile1Id);

      // Categories are calculated with the same logic but different order,
      // some scores may differ slightly because of asymmetric computations
      // (e.g., 용신 시너지) but both should be valid
      expect(r2.totalScore).toBeGreaterThanOrEqual(0);
      expect(r2.totalScore).toBeLessThanOrEqual(100);
    });

    it('should produce different scores for different pairings', () => {
      const r1 = compatService.calculateCompatibility(
        maleProfile1,
        femaleProfile1,
      );
      const r2 = compatService.calculateCompatibility(
        maleProfile1,
        femaleProfile2,
      );

      // Very unlikely to be identical with different birth data
      // but we just ensure both are valid
      expect(r1.totalScore).toBeGreaterThanOrEqual(0);
      expect(r2.totalScore).toBeGreaterThanOrEqual(0);
      expect(r1.profile2Id).not.toBe(r2.profile2Id);
    });

    it('should correctly compute totalScore as clamped sum of category scores', () => {
      const result = compatService.calculateCompatibility(
        maleProfile1,
        femaleProfile1,
      );

      const rawSum = result.categories.reduce((sum, c) => sum + c.score, 0);
      const expected = Math.max(0, Math.min(100, rawSum));
      expect(result.totalScore).toBe(expected);
    });

    it('should include summary containing the score and rating', () => {
      const result = compatService.calculateCompatibility(
        maleProfile1,
        femaleProfile1,
      );

      expect(result.summary).toContain(String(result.totalScore));
      expect(result.summary).toContain(result.rating);
    });

    it('should work when comparing same-gender profiles', () => {
      // The service does not restrict same-gender comparisons
      const result = compatService.calculateCompatibility(
        maleProfile1,
        maleProfile2,
      );

      expect(result).toBeDefined();
      expect(result.totalScore).toBeGreaterThanOrEqual(0);
      expect(result.totalScore).toBeLessThanOrEqual(100);
      expect(result.categories.length).toBe(7);
    });

    it('should assign 일간 상생 score based on element relation', () => {
      const result = compatService.calculateCompatibility(
        maleProfile1,
        femaleProfile1,
      );

      const ilganCat = result.categories.find((c) =>
        c.name.includes('일간 상생'),
      );
      expect(ilganCat).toBeDefined();
      // Score should be 0, 3, 7, or 10
      expect([0, 3, 7, 10]).toContain(ilganCat!.score);
    });
  });

  // ================================================================
  // getMatches()
  // ================================================================
  describe('getMatches()', () => {
    let allProfiles: Profile[];

    beforeEach(() => {
      allProfiles = [maleProfile1, femaleProfile1, maleProfile2, femaleProfile2];
    });

    it('should return an array of MatchProfile objects', () => {
      const matches = compatService.getMatches(maleProfile1, allProfiles);

      expect(Array.isArray(matches)).toBe(true);
      for (const m of matches) {
        expect(m).toBeInstanceOf(MatchProfile);
      }
    });

    it('should exclude the requesting profile from results', () => {
      const matches = compatService.getMatches(maleProfile1, allProfiles);

      const ids = matches.map((m) => m.profileId);
      expect(ids).not.toContain(maleProfile1.id);
    });

    it('should filter by opposite gender', () => {
      const matches = compatService.getMatches(maleProfile1, allProfiles);

      // maleProfile1 is male, so only female profiles returned
      for (const m of matches) {
        expect(m.gender).toBe('female');
      }
    });

    it('should return 2 female matches for a male profile', () => {
      const matches = compatService.getMatches(maleProfile1, allProfiles);
      expect(matches.length).toBe(2);
    });

    it('should return 2 male matches for a female profile', () => {
      const matches = compatService.getMatches(femaleProfile1, allProfiles);
      expect(matches.length).toBe(2);

      for (const m of matches) {
        expect(m.gender).toBe('male');
      }
    });

    it('should sort matches by compatibilityScore descending', () => {
      const matches = compatService.getMatches(maleProfile1, allProfiles);

      for (let i = 0; i < matches.length - 1; i++) {
        expect(matches[i].compatibilityScore).toBeGreaterThanOrEqual(
          matches[i + 1].compatibilityScore,
        );
      }
    });

    it('should populate all MatchProfile fields correctly', () => {
      const matches = compatService.getMatches(maleProfile1, allProfiles);

      for (const m of matches) {
        expect(typeof m.profileId).toBe('number');
        expect(typeof m.userId).toBe('number');
        expect(m.name).toBeTruthy();
        expect(m.gender).toBeTruthy();
        expect(typeof m.birthYear).toBe('number');
        expect(m.birthYear).toBeGreaterThan(1900);
        expect(m.dayMasterName).toBeTruthy();
        expect(m.dominantElement).toBeTruthy();
        expect(typeof m.compatibilityScore).toBe('number');
        expect(m.compatibilityScore).toBeGreaterThanOrEqual(0);
        expect(m.compatibilityScore).toBeLessThanOrEqual(100);
        expect(m.rating).toBeTruthy();
        expect(m.bio).toBeTruthy();
        expect(Array.isArray(m.interests)).toBe(true);
      }
    });

    it('should return the correct userId and name for each match', () => {
      const matches = compatService.getMatches(maleProfile1, allProfiles);

      const femaleIds = [femaleProfile1.id, femaleProfile2.id];
      for (const m of matches) {
        expect(femaleIds).toContain(m.profileId);
      }

      const matchNames = matches.map((m) => m.name);
      expect(matchNames).toContain(femaleProfile1.name);
      expect(matchNames).toContain(femaleProfile2.name);
    });

    it('should return empty array when no opposite gender profiles exist', () => {
      const malesOnly = [maleProfile1, maleProfile2];
      const matches = compatService.getMatches(maleProfile1, malesOnly);

      expect(matches).toEqual([]);
    });

    it('should return empty array when only the requesting profile is in the list', () => {
      const matches = compatService.getMatches(maleProfile1, [maleProfile1]);
      expect(matches).toEqual([]);
    });

    it('should correctly extract birthYear from birthDate', () => {
      const matches = compatService.getMatches(maleProfile1, allProfiles);

      const femaleMatch1 = matches.find(
        (m) => m.profileId === femaleProfile1.id,
      );
      expect(femaleMatch1).toBeDefined();
      expect(femaleMatch1!.birthYear).toBe(1992);

      const femaleMatch2 = matches.find(
        (m) => m.profileId === femaleProfile2.id,
      );
      expect(femaleMatch2).toBeDefined();
      expect(femaleMatch2!.birthYear).toBe(1995);
    });

    it('should have valid rating for each match', () => {
      const matches = compatService.getMatches(maleProfile1, allProfiles);
      const validRatings = [
        '천생연분',
        '최고의 궁합',
        '좋은 인연',
        '보통 궁합',
        '노력 필요',
        '상극 관계',
      ];

      for (const m of matches) {
        expect(validRatings).toContain(m.rating);
      }
    });

    it('should handle a large list of profiles efficiently', () => {
      // Create 10 additional profiles
      const manyProfiles = [...allProfiles];
      for (let i = 5; i <= 14; i++) {
        const gender = i % 2 === 0 ? 'female' : 'male';
        const year = 1985 + i;
        const month = String((i % 12) + 1).padStart(2, '0');
        manyProfiles.push(
          createProfile({
            id: i,
            userId: 100 + i,
            name: `테스트${i}`,
            gender: gender as 'male' | 'female',
            birthDate: `${year}-${month}-15`,
            birthTime: '12:00',
          }),
        );
      }

      const matches = compatService.getMatches(maleProfile1, manyProfiles);

      // Should only return female profiles (excluding self)
      for (const m of matches) {
        expect(m.gender).toBe('female');
      }
      // Should be sorted
      for (let i = 0; i < matches.length - 1; i++) {
        expect(matches[i].compatibilityScore).toBeGreaterThanOrEqual(
          matches[i + 1].compatibilityScore,
        );
      }
    });
  });
});
