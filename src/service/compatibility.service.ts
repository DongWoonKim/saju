import { Injectable } from '@nestjs/common';
import { Profile } from '../model/user.model';
import {
  CompatibilityResult,
  CompatibilityCategory,
  HarmonyDetail,
  MatchProfile,
} from '../model/compatibility.model';
import { Saju } from '../model/saju.model';

@Injectable()
export class CompatibilityService {
  private 천간 = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
  private 지지 = [
    '자',
    '축',
    '인',
    '묘',
    '진',
    '사',
    '오',
    '미',
    '신',
    '유',
    '술',
    '해',
  ];
  private 천간오행 = [
    '목',
    '목',
    '화',
    '화',
    '토',
    '토',
    '금',
    '금',
    '수',
    '수',
  ];
  private 지지오행 = [
    '수',
    '토',
    '목',
    '목',
    '토',
    '화',
    '화',
    '토',
    '금',
    '금',
    '토',
    '수',
  ];
  private 오행목록 = ['목', '화', '토', '금', '수'];

  // 천간합 쌍: [간1, 간2, 합화오행]
  private 천간합쌍: [string, string, string][] = [
    ['갑', '기', '토'],
    ['을', '경', '금'],
    ['병', '신', '수'],
    ['정', '임', '목'],
    ['무', '계', '화'],
  ];

  // 지지육합 쌍: [지1, 지2, 합화오행]
  private 지지육합쌍: [string, string, string][] = [
    ['자', '축', '토'],
    ['인', '해', '목'],
    ['묘', '술', '화'],
    ['진', '유', '금'],
    ['사', '신', '수'],
    ['오', '미', '화'],
  ];

  // 지지충 쌍
  private 지지충쌍: [string, string][] = [
    ['자', '오'],
    ['축', '미'],
    ['인', '신'],
    ['묘', '유'],
    ['진', '술'],
    ['사', '해'],
  ];

  // 지지삼합: [지1, 지2, 지3, 합화오행]
  private 지지삼합: [string, string, string, string][] = [
    ['인', '오', '술', '화'],
    ['사', '유', '축', '금'],
    ['신', '자', '진', '수'],
    ['해', '묘', '미', '목'],
  ];

  calculateCompatibility(
    profile1: Profile,
    profile2: Profile,
  ): CompatibilityResult {
    const saju1 = profile1.saju;
    const saju2 = profile2.saju;

    const categories: CompatibilityCategory[] = [
      this.calc천간합(saju1, saju2),
      this.calc지지육합(saju1, saju2),
      this.calc지지충(saju1, saju2),
      this.calc오행보완(saju1, saju2),
      this.calc용신시너지(saju1, saju2),
      this.calc일간상생(saju1, saju2),
      this.calc지지삼합(saju1, saju2),
    ];

    const rawScore = categories.reduce((sum, c) => sum + c.score, 0);
    const totalScore = Math.max(0, Math.min(100, rawScore));
    const rating = this.getRating(totalScore);

    const result = new CompatibilityResult();
    result.profile1Id = profile1.id;
    result.profile2Id = profile2.id;
    result.totalScore = totalScore;
    result.rating = rating;
    result.categories = categories;
    result.summary = this.generateSummary(
      profile1,
      profile2,
      totalScore,
      rating,
      categories,
    );
    result.strengths = this.findStrengths(categories);
    result.challenges = this.findChallenges(categories);
    result.advice = this.generateAdvice(saju1, saju2, totalScore, categories);

    return result;
  }

  getMatches(profile: Profile, allProfiles: Profile[]): MatchProfile[] {
    return allProfiles
      .filter((p) => p.id !== profile.id && p.gender !== profile.gender)
      .map((other) => {
        const result = this.calculateCompatibility(profile, other);
        const mp = new MatchProfile();
        mp.profileId = other.id;
        mp.userId = other.userId;
        mp.name = other.name;
        mp.gender = other.gender;
        mp.birthYear = parseInt(other.birthDate.split('-')[0], 10);
        mp.dayMasterName = other.saju.interpretation.dayMaster.name;
        mp.dominantElement = other.saju.interpretation.fiveElements.dominant;
        mp.compatibilityScore = result.totalScore;
        mp.rating = result.rating;
        mp.bio = other.bio;
        mp.interests = other.interests;
        return mp;
      })
      .sort((a, b) => b.compatibilityScore - a.compatibilityScore);
  }

  // ===== 1. 천간합 (max 15점) =====
  private calc천간합(saju1: Saju, saju2: Saju): CompatibilityCategory {
    const stems1 = this.get천간들(saju1);
    const stems2 = this.get천간들(saju2);
    const details: HarmonyDetail[] = [];
    let score = 0;

    for (let i = 0; i < stems1.length; i++) {
      for (let j = 0; j < stems2.length; j++) {
        const match = this.find천간합(stems1[i], stems2[j]);
        if (match) {
          const pillarName1 = ['년주', '월주', '일주', '시주'][i];
          const pillarName2 = ['년주', '월주', '일주', '시주'][j];
          // 일주 천간 매치시 가중치
          const weight = i === 2 || j === 2 ? 5 : 3;
          score += weight;
          details.push({
            label: `${stems1[i]}+${stems2[j]} ${match}합`,
            effect: `${pillarName1}↔${pillarName2} 천간합 (+${weight}점)`,
          });
        }
      }
    }

    score = Math.min(score, 15);

    return this.makeCategory(
      '천간합 (天干合)',
      score,
      15,
      score >= 10
        ? '천간의 조화가 매우 좋아 서로 끌리는 기운이 강합니다.'
        : score >= 5
          ? '천간에서 부분적인 합이 있어 기본적인 인연이 있습니다.'
          : '천간합이 적어 의식적인 노력이 필요한 관계입니다.',
      details,
    );
  }

  // ===== 2. 지지육합 (max 15점) =====
  private calc지지육합(saju1: Saju, saju2: Saju): CompatibilityCategory {
    const branches1 = this.get지지들(saju1);
    const branches2 = this.get지지들(saju2);
    const details: HarmonyDetail[] = [];
    let score = 0;

    for (let i = 0; i < branches1.length; i++) {
      for (let j = 0; j < branches2.length; j++) {
        const match = this.find지지육합(branches1[i], branches2[j]);
        if (match) {
          const pillarName1 = ['년주', '월주', '일주', '시주'][i];
          const pillarName2 = ['년주', '월주', '일주', '시주'][j];
          const weight = i === 2 || j === 2 ? 5 : 3;
          score += weight;
          details.push({
            label: `${branches1[i]}+${branches2[j]} ${match}합`,
            effect: `${pillarName1}↔${pillarName2} 지지육합 (+${weight}점)`,
          });
        }
      }
    }

    score = Math.min(score, 15);

    return this.makeCategory(
      '지지육합 (地支六合)',
      score,
      15,
      score >= 10
        ? '지지의 합이 강해 깊은 정서적 유대감을 형성합니다.'
        : score >= 5
          ? '지지에서 합이 있어 정서적 교감이 있는 관계입니다.'
          : '지지합이 부족해 감정적 교류에 노력이 필요합니다.',
      details,
    );
  }

  // ===== 3. 지지충 (최대 -10점) =====
  private calc지지충(saju1: Saju, saju2: Saju): CompatibilityCategory {
    const branches1 = this.get지지들(saju1);
    const branches2 = this.get지지들(saju2);
    const details: HarmonyDetail[] = [];
    let score = 0;

    for (let i = 0; i < branches1.length; i++) {
      for (let j = 0; j < branches2.length; j++) {
        if (this.is지지충(branches1[i], branches2[j])) {
          const pillarName1 = ['년주', '월주', '일주', '시주'][i];
          const pillarName2 = ['년주', '월주', '일주', '시주'][j];
          const penalty = i === 2 || j === 2 ? -5 : -3;
          score += penalty;
          details.push({
            label: `${branches1[i]}+${branches2[j]} 충`,
            effect: `${pillarName1}↔${pillarName2} 지지충 (${penalty}점)`,
          });
        }
      }
    }

    score = Math.max(score, -10);

    return this.makeCategory(
      '지지충 (地支沖)',
      score,
      0,
      score <= -7
        ? '지지충이 강해 갈등과 마찰이 예상됩니다. 서로의 차이를 인정하는 자세가 중요합니다.'
        : score <= -3
          ? '일부 충이 있어 가끔 의견 충돌이 있을 수 있습니다.'
          : '지지충이 없어 관계가 비교적 안정적입니다.',
      details,
    );
  }

  // ===== 4. 오행 보완도 (max 30점) =====
  private calc오행보완(saju1: Saju, saju2: Saju): CompatibilityCategory {
    const fe1 = saju1.interpretation.fiveElements;
    const fe2 = saju2.interpretation.fiveElements;
    const details: HarmonyDetail[] = [];
    let score = 0;

    const counts1 = [fe1.wood, fe1.fire, fe1.earth, fe1.metal, fe1.water];
    const counts2 = [fe2.wood, fe2.fire, fe2.earth, fe2.metal, fe2.water];
    const names = ['목(木)', '화(火)', '토(土)', '금(金)', '수(水)'];

    // 상대가 나의 부족한 오행을 채워주는지 (양방향)
    let complementScore = 0;
    for (let i = 0; i < 5; i++) {
      if (counts1[i] === 0 && counts2[i] >= 2) {
        complementScore += 4;
        details.push({
          label: `${names[i]} 보완`,
          effect: `${saju1.name}에게 부족한 ${names[i]}을 ${saju2.name}이(가) 채워줍니다.`,
        });
      } else if (counts1[i] <= 1 && counts2[i] >= 2) {
        complementScore += 2;
        details.push({
          label: `${names[i]} 보완`,
          effect: `${saju2.name}의 ${names[i]} 기운이 ${saju1.name}을(를) 보완합니다.`,
        });
      }
      if (counts2[i] === 0 && counts1[i] >= 2) {
        complementScore += 4;
        details.push({
          label: `${names[i]} 보완`,
          effect: `${saju2.name}에게 부족한 ${names[i]}을 ${saju1.name}이(가) 채워줍니다.`,
        });
      } else if (counts2[i] <= 1 && counts1[i] >= 2) {
        complementScore += 2;
        details.push({
          label: `${names[i]} 보완`,
          effect: `${saju1.name}의 ${names[i]} 기운이 ${saju2.name}을(를) 보완합니다.`,
        });
      }
    }
    score += Math.min(complementScore, 20);

    // 합산 분포의 균형도 (분산 역비례)
    const combined = counts1.map((c, i) => c + counts2[i]);
    const total = combined.reduce((a, b) => a + b, 0);
    const avg = total / 5;
    const variance = combined.reduce((sum, c) => sum + (c - avg) ** 2, 0) / 5;
    const balanceScore = Math.round(Math.max(0, 10 - variance));
    score += balanceScore;

    if (balanceScore >= 7) {
      details.push({
        label: '오행 균형',
        effect: '두 사람의 오행이 합쳐지면 매우 균형 잡힌 기운을 이룹니다.',
      });
    } else if (balanceScore >= 4) {
      details.push({
        label: '오행 균형',
        effect: '합산 오행이 비교적 균형을 이루고 있습니다.',
      });
    } else {
      details.push({
        label: '오행 편중',
        effect: '합산해도 특정 오행에 치우쳐 있어 균형 보완이 필요합니다.',
      });
    }

    score = Math.min(score, 30);

    return this.makeCategory(
      '오행 보완도 (五行 補完)',
      score,
      30,
      score >= 20
        ? '서로의 부족한 오행을 절묘하게 채워주는 이상적인 조합입니다.'
        : score >= 10
          ? '오행의 보완 관계가 있어 함께하면 시너지가 발생합니다.'
          : '오행의 보완도가 낮아 비슷한 성향이 강화될 수 있습니다.',
      details,
    );
  }

  // ===== 5. 용신 시너지 (max 20점) =====
  private calc용신시너지(saju1: Saju, saju2: Saju): CompatibilityCategory {
    const details: HarmonyDetail[] = [];
    let score = 0;

    const 용신오행1 = this.parse용신오행(
      saju1.interpretation.totalFortune.coreElement,
    );
    const 용신오행2 = this.parse용신오행(
      saju2.interpretation.totalFortune.coreElement,
    );

    const dominant1 = saju1.interpretation.fiveElements.dominant;
    const dominant2 = saju2.interpretation.fiveElements.dominant;

    // 상대의 dominant 오행이 나의 용신이면 +10점 (양방향)
    if (용신오행1.includes(dominant2)) {
      score += 10;
      details.push({
        label: `${saju2.name}→${saju1.name} 용신`,
        effect: `${saju2.name}의 강한 ${dominant2} 기운이 ${saju1.name}의 용신(${용신오행1.join(',')})을 채워줍니다.`,
      });
    } else if (용신오행1.some((oh) => this.is상생(dominant2, oh))) {
      score += 5;
      details.push({
        label: `${saju2.name}→${saju1.name} 간접 보완`,
        effect: `${saju2.name}의 ${dominant2} 기운이 ${saju1.name}의 용신을 간접적으로 돕습니다.`,
      });
    }

    if (용신오행2.includes(dominant1)) {
      score += 10;
      details.push({
        label: `${saju1.name}→${saju2.name} 용신`,
        effect: `${saju1.name}의 강한 ${dominant1} 기운이 ${saju2.name}의 용신(${용신오행2.join(',')})을 채워줍니다.`,
      });
    } else if (용신오행2.some((oh) => this.is상생(dominant1, oh))) {
      score += 5;
      details.push({
        label: `${saju1.name}→${saju2.name} 간접 보완`,
        effect: `${saju1.name}의 ${dominant1} 기운이 ${saju2.name}의 용신을 간접적으로 돕습니다.`,
      });
    }

    score = Math.min(score, 20);

    if (details.length === 0) {
      details.push({
        label: '용신 무관',
        effect:
          '서로의 용신과 직접적인 연관은 적으나, 다른 방면에서 보완이 가능합니다.',
      });
    }

    return this.makeCategory(
      '용신 시너지 (用神 相助)',
      score,
      20,
      score >= 15
        ? '서로가 상대의 운명적 필요를 채워주는 놀라운 시너지가 있습니다.'
        : score >= 8
          ? '한쪽이 상대에게 큰 도움이 되는 관계입니다.'
          : '용신 시너지는 약하지만 다른 궁합 요소로 보완됩니다.',
      details,
    );
  }

  // ===== 6. 일간 상생 (max 10점) =====
  private calc일간상생(saju1: Saju, saju2: Saju): CompatibilityCategory {
    const details: HarmonyDetail[] = [];
    const 일간1 = saju1.dayPillar.천간;
    const 일간2 = saju2.dayPillar.천간;
    const 일간오행1 = this.천간오행[this.천간.indexOf(일간1)];
    const 일간오행2 = this.천간오행[this.천간.indexOf(일간2)];

    let score: number;
    let relation: string;

    if (
      this.is상생(일간오행1, 일간오행2) ||
      this.is상생(일간오행2, 일간오행1)
    ) {
      score = 10;
      relation = '상생';
      const generator = this.is상생(일간오행1, 일간오행2)
        ? saju1.name
        : saju2.name;
      const receiver = this.is상생(일간오행1, 일간오행2)
        ? saju2.name
        : saju1.name;
      details.push({
        label: `${일간오행1}↔${일간오행2} 상생`,
        effect: `${generator}이(가) ${receiver}을(를) 생해주는 상생 관계로, 자연스러운 조화를 이룹니다.`,
      });
    } else if (일간오행1 === 일간오행2) {
      score = 7;
      relation = '비화';
      details.push({
        label: `${일간오행1}↔${일간오행2} 비화`,
        effect:
          '같은 오행으로 동질감과 이해가 깊은 관계입니다. 서로를 잘 알아봅니다.',
      });
    } else if (
      this.is상극(일간오행1, 일간오행2) ||
      this.is상극(일간오행2, 일간오행1)
    ) {
      score = 0;
      relation = '상극';
      details.push({
        label: `${일간오행1}↔${일간오행2} 상극`,
        effect:
          '상극 관계로 갈등이 생기기 쉬우나, 서로의 부족함을 자극하여 성장의 계기가 될 수 있습니다.',
      });
    } else {
      score = 3;
      relation = '무관';
      details.push({
        label: `${일간오행1}↔${일간오행2}`,
        effect: '직접적인 상생/상극은 아니지만 무난한 관계입니다.',
      });
    }

    return this.makeCategory(
      '일간 상생 (日干 相生)',
      score,
      10,
      relation === '상생'
        ? '일간이 상생 관계로, 자연스럽게 서로를 도우며 성장하는 최고의 궁합입니다.'
        : relation === '비화'
          ? '같은 오행의 일간으로 서로를 깊이 이해하며 공감대가 큽니다.'
          : relation === '상극'
            ? '일간이 상극이지만, 역설적으로 강한 끌림과 긴장감이 공존합니다.'
            : '특별한 상생/상극은 없지만 안정적인 관계를 유지할 수 있습니다.',
      details,
    );
  }

  // ===== 7. 지지삼합 보너스 (max 10점) =====
  private calc지지삼합(saju1: Saju, saju2: Saju): CompatibilityCategory {
    const branches1 = this.get지지들(saju1);
    const branches2 = this.get지지들(saju2);
    const allBranches = [...branches1, ...branches2];
    const details: HarmonyDetail[] = [];
    let score = 0;

    for (const [b1, b2, b3, element] of this.지지삼합) {
      const has1 = allBranches.includes(b1);
      const has2 = allBranches.includes(b2);
      const has3 = allBranches.includes(b3);

      if (has1 && has2 && has3) {
        score += 5;
        details.push({
          label: `${b1}${b2}${b3} 삼합 ${element}국`,
          effect: `두 사람의 지지가 ${b1}${b2}${b3} 삼합을 이루어 ${element}의 강한 기운이 형성됩니다.`,
        });
      } else if ([has1, has2, has3].filter(Boolean).length === 2) {
        score += 2;
        const present = [b1, b2, b3].filter((b) => allBranches.includes(b));
        details.push({
          label: `${present.join('')} 반삼합`,
          effect: `${present.join('+')}의 부분 삼합으로 ${element} 기운이 일부 형성됩니다.`,
        });
      }
    }

    score = Math.min(score, 10);

    if (details.length === 0) {
      details.push({
        label: '삼합 없음',
        effect: '지지 삼합은 형성되지 않았으나, 다른 합에서 보완됩니다.',
      });
    }

    return this.makeCategory(
      '지지삼합 (地支三合)',
      score,
      10,
      score >= 8
        ? '강력한 삼합이 형성되어 두 사람이 만나면 특별한 에너지가 만들어집니다.'
        : score >= 4
          ? '부분적 삼합이 있어 함께할 때 좋은 기운이 생깁니다.'
          : '삼합은 약하지만 다른 궁합 요소가 이를 보완합니다.',
      details,
    );
  }

  // ===== 헬퍼 메서드 =====

  private get천간들(saju: Saju): string[] {
    return [
      saju.yearPillar.천간,
      saju.monthPillar.천간,
      saju.dayPillar.천간,
      saju.timePillar.천간,
    ];
  }

  private get지지들(saju: Saju): string[] {
    return [
      saju.yearPillar.지지,
      saju.monthPillar.지지,
      saju.dayPillar.지지,
      saju.timePillar.지지,
    ];
  }

  private find천간합(a: string, b: string): string | null {
    for (const [s1, s2, element] of this.천간합쌍) {
      if ((a === s1 && b === s2) || (a === s2 && b === s1)) return element;
    }
    return null;
  }

  private find지지육합(a: string, b: string): string | null {
    for (const [b1, b2, element] of this.지지육합쌍) {
      if ((a === b1 && b === b2) || (a === b2 && b === b1)) return element;
    }
    return null;
  }

  private is지지충(a: string, b: string): boolean {
    return this.지지충쌍.some(
      ([c1, c2]) => (a === c1 && b === c2) || (a === c2 && b === c1),
    );
  }

  private is상생(a: string, b: string): boolean {
    const ia = this.오행목록.indexOf(a);
    const ib = this.오행목록.indexOf(b);
    return (ia + 1) % 5 === ib;
  }

  private is상극(a: string, b: string): boolean {
    const ia = this.오행목록.indexOf(a);
    const ib = this.오행목록.indexOf(b);
    return (ia + 2) % 5 === ib;
  }

  private parse용신오행(coreElementStr: string): string[] {
    // coreElement 형식: "수(水), 금(金)" → ['수', '금']
    const results: string[] = [];
    for (const oh of this.오행목록) {
      if (coreElementStr.includes(oh)) results.push(oh);
    }
    return results;
  }

  private makeCategory(
    name: string,
    score: number,
    maxScore: number,
    description: string,
    details: HarmonyDetail[],
  ): CompatibilityCategory {
    const cat = new CompatibilityCategory();
    cat.name = name;
    cat.score = score;
    cat.maxScore = maxScore;
    cat.description = description;
    cat.details = details;
    return cat;
  }

  private getRating(score: number): string {
    if (score >= 90) return '천생연분';
    if (score >= 75) return '최고의 궁합';
    if (score >= 60) return '좋은 인연';
    if (score >= 45) return '보통 궁합';
    if (score >= 30) return '노력 필요';
    return '상극 관계';
  }

  private generateSummary(
    p1: Profile,
    p2: Profile,
    score: number,
    rating: string,
    _categories: CompatibilityCategory[],
  ): string {
    const dayElement1 = p1.saju.interpretation.dayMaster.name;
    const dayElement2 = p2.saju.interpretation.dayMaster.name;

    let summary = `${p1.name}(${dayElement1})님과 ${p2.name}(${dayElement2})님의 궁합은 `;

    if (score >= 90) {
      summary += `${score}점으로 '${rating}' 등급입니다! 하늘이 맺어준 인연이라 할 수 있을 정도로 환상적인 궁합입니다. 서로의 부족한 부분을 채워주고, 함께할수록 더 빛나는 관계입니다.`;
    } else if (score >= 75) {
      summary += `${score}점으로 '${rating}' 등급입니다. 매우 좋은 궁합으로, 서로에게 긍정적인 영향을 주고받는 관계입니다. 자연스러운 조화와 끌림이 있습니다.`;
    } else if (score >= 60) {
      summary += `${score}점으로 '${rating}' 등급입니다. 좋은 궁합으로, 서로를 이해하고 존중하면 더욱 발전할 수 있는 관계입니다.`;
    } else if (score >= 45) {
      summary += `${score}점으로 '${rating}' 등급입니다. 특별한 장단점이 공존하는 관계로, 서로의 차이를 인정하고 배려하면 좋은 관계를 유지할 수 있습니다.`;
    } else if (score >= 30) {
      summary += `${score}점으로 '${rating}' 등급입니다. 서로 다른 기운이 강하지만, 그만큼 새로운 시각을 배울 수 있는 관계입니다. 인내와 이해가 중요합니다.`;
    } else {
      summary += `${score}점으로 '${rating}' 등급입니다. 상반된 기운이 강하지만, 이를 극복한다면 오히려 가장 강한 유대를 형성할 수 있습니다.`;
    }

    return summary;
  }

  private findStrengths(categories: CompatibilityCategory[]): string[] {
    const strengths: string[] = [];
    for (const cat of categories) {
      if (cat.maxScore > 0 && cat.score >= cat.maxScore * 0.6) {
        strengths.push(`${cat.name}: ${cat.description}`);
      }
    }
    if (strengths.length === 0) {
      strengths.push(
        '서로 다른 매력으로 새로운 시각을 선물할 수 있는 관계입니다.',
      );
    }
    return strengths;
  }

  private findChallenges(categories: CompatibilityCategory[]): string[] {
    const challenges: string[] = [];
    for (const cat of categories) {
      if (
        cat.score < 0 ||
        (cat.maxScore > 0 && cat.score <= cat.maxScore * 0.2)
      ) {
        challenges.push(`${cat.name}: ${cat.description}`);
      }
    }
    if (challenges.length === 0) {
      challenges.push(
        '특별히 큰 갈등 요소는 보이지 않습니다. 소소한 차이를 존중하면 좋겠습니다.',
      );
    }
    return challenges;
  }

  private generateAdvice(
    saju1: Saju,
    saju2: Saju,
    score: number,
    categories: CompatibilityCategory[],
  ): string {
    const 일간오행1 = this.천간오행[this.천간.indexOf(saju1.dayPillar.천간)];
    const 일간오행2 = this.천간오행[this.천간.indexOf(saju2.dayPillar.천간)];

    const adviceMap: Record<string, string> = {
      목: '자연 속 데이트나 함께 성장하는 활동',
      화: '활동적이고 열정적인 데이트',
      토: '안정적이고 편안한 만남',
      금: '문화생활이나 격식 있는 데이트',
      수: '지적인 대화나 여행',
    };

    let advice = '';

    if (score >= 75) {
      advice = `두 분은 이미 훌륭한 궁합을 가지고 있습니다. ${adviceMap[일간오행1] || '편안한 만남'}을 통해 관계를 더욱 깊이 발전시켜 보세요. `;
    } else if (score >= 45) {
      advice = `서로의 차이를 강점으로 만들어 보세요. ${adviceMap[일간오행2] || '다양한 활동'}을 함께 하면서 새로운 면을 발견할 수 있습니다. `;
    } else {
      advice =
        '서로 다른 기운이지만, 이것이 오히려 강한 끌림의 원천이 될 수 있습니다. ';
    }

    // 충이 있으면 추가 조언
    const 충cat = categories.find((c) => c.name.includes('지지충'));
    if (충cat && 충cat.score < -3) {
      advice +=
        '지지충이 있으므로 감정적 대립 시 한 발 물러서는 여유가 필요합니다. ';
    }

    // 보완이 좋으면 추가 조언
    const 보완cat = categories.find((c) => c.name.includes('오행 보완'));
    if (보완cat && 보완cat.score >= 20) {
      advice +=
        '오행적으로 서로를 완벽하게 보완하니, 함께하는 시간이 길수록 서로에게 좋은 영향을 줍니다.';
    }

    return advice.trim();
  }
}
