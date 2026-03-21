import { Injectable } from '@nestjs/common';
import {
  Saju,
  Pillar,
  SajuRequest,
  SajuInterpretation,
  DayMasterInfo,
  FiveElementsAnalysis,
  MajorCycle,
  TotalFortune,
  YearlyFortune,
} from '../model/saju.model';

interface DestinyResult {
  score: number;
  type: string;
  용신: string;
  기신: string;
}

interface DayMasterData {
  element: string;
  name: string;
  hanja: string;
  personality: string[];
  strengths: string[];
  weaknesses: string[];
}

@Injectable()
export class SajuService {
  private 천간 = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
  private 천간한자 = [
    '甲',
    '乙',
    '丙',
    '丁',
    '戊',
    '己',
    '庚',
    '辛',
    '壬',
    '癸',
  ];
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
  private 지지한자 = [
    '子',
    '丑',
    '寅',
    '卯',
    '辰',
    '巳',
    '午',
    '未',
    '申',
    '酉',
    '戌',
    '亥',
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

  // 절입일 (각 월의 절기 시작 근사일)
  private 절입일 = [
    { month: 1, day: 6 }, // 소한 → 축월
    { month: 2, day: 4 }, // 입춘 → 인월
    { month: 3, day: 6 }, // 경칩 → 묘월
    { month: 4, day: 5 }, // 청명 → 진월
    { month: 5, day: 6 }, // 입하 → 사월
    { month: 6, day: 6 }, // 망종 → 오월
    { month: 7, day: 7 }, // 소서 → 미월
    { month: 8, day: 8 }, // 입추 → 신월
    { month: 9, day: 8 }, // 백로 → 유월
    { month: 10, day: 8 }, // 한로 → 술월
    { month: 11, day: 7 }, // 입동 → 해월
    { month: 12, day: 7 }, // 대설 → 자월
  ];

  // 십성 해석 데이터
  private 십성해석: Record<
    string,
    {
      name: string;
      rating: string;
      description: string;
      career: string;
      relationship: string;
      health: string;
    }
  > = {
    비견: {
      name: '비견(比肩)',
      rating: '보통',
      description:
        '나와 같은 기운이 들어오는 시기로, 독립심과 자존심이 강해집니다. 동업이나 협력 관계에서 경쟁 구도가 형성될 수 있으며, 자기주장이 강해져 주변과 마찰이 생길 수 있습니다. 자신만의 영역을 확보하고 독자적인 길을 개척하는 데 유리한 시기입니다. 다만, 재물의 분산이 일어나기 쉬우니 투자나 동업에 신중해야 합니다.',
      career:
        '동료나 경쟁자가 늘어나는 시기입니다. 독립 사업이나 프리랜서로 전환하기 좋은 때이나, 동업은 피하는 것이 좋습니다. 경쟁 속에서 실력을 키우면 큰 성장을 이룰 수 있습니다. 재물 지출이 많아질 수 있으니 불필요한 소비를 줄이세요.',
      relationship:
        '비슷한 성향의 사람들과 인연이 생기며, 형제자매나 동기와의 관계가 중요해집니다. 지나친 경쟁심은 관계를 해칠 수 있으니 양보와 타협의 자세가 필요합니다.',
      health:
        '과로와 스트레스에 주의하세요. 경쟁심으로 인한 긴장이 체력을 소모시킬 수 있습니다. 규칙적인 운동과 충분한 휴식이 필요합니다.',
    },
    겁재: {
      name: '겁재(劫財)',
      rating: '흉',
      description:
        '재물의 손실과 인간관계의 변동이 일어나기 쉬운 시기입니다. 예상치 못한 지출이 생기거나, 투자 손실을 볼 수 있습니다. 주변 사람으로 인한 재산 피해에 특히 주의해야 합니다. 그러나 이 시기는 독립심과 추진력이 강해지므로, 새로운 도전을 시작하기에도 적합합니다. 보증이나 대출은 반드시 피하세요.',
      career:
        '재물 손실에 유의하고, 보증이나 투기성 투자는 절대 피해야 합니다. 직장에서는 동료와의 갈등이 생길 수 있으며, 사업에서는 배신이나 횡령에 주의가 필요합니다. 실력을 갈고닦아 내실을 다지는 시기로 활용하세요.',
      relationship:
        '인간관계에 큰 변동이 올 수 있습니다. 친한 사람에게 배신당하거나 금전 관계로 다툼이 생길 수 있습니다. 금전 거래는 가급적 피하고, 신뢰할 수 있는 소수의 관계에 집중하세요.',
      health:
        '사고수에 주의하세요. 무리한 활동이나 과격한 운동은 삼가고, 교통사고나 수술 등 외과적 문제에 유의해야 합니다.',
    },
    식신: {
      name: '식신(食神)',
      rating: '길',
      description:
        '의식주가 풍족해지고 여유로운 시기입니다. 창의력과 표현력이 극대화되어 예술, 문학, 요리 등 창작 분야에서 빛을 발합니다. 먹고 마시는 즐거움이 커지며, 풍요롭고 낙천적인 기운이 감돕니다. 건강하고 평화로운 시기로, 자녀운도 좋습니다. 학문이나 기술을 연마하기에도 최적의 시기입니다.',
      career:
        '안정적인 수입이 보장되며, 창의적인 분야에서 두각을 나타냅니다. 요식업, 예술, 교육, 기술직에서 특히 좋은 성과를 거둘 수 있습니다. 부동산이나 안정적 투자에 유리한 시기이며, 꾸준한 노력이 결실을 맺습니다.',
      relationship:
        '대인관계가 원만해지고 여유로운 교류가 이루어집니다. 음식이나 취미를 함께 즐기는 모임에서 좋은 인연을 만날 수 있습니다. 자녀와의 관계도 좋아지며, 가정에 평화가 깃듭니다.',
      health:
        '전반적으로 건강하나, 과식과 비만에 주의하세요. 미식을 즐기되 절제가 필요합니다. 소화기 계통을 관리하고, 적당한 운동으로 체중을 조절하세요.',
    },
    상관: {
      name: '상관(傷官)',
      rating: '보통',
      description:
        '자유분방하고 반항적인 기운이 강해지는 시기입니다. 기존의 틀을 벗어나 새로운 것을 추구하며, 표현력과 언변이 날카로워집니다. 예술적 재능이 폭발하지만, 권위에 도전하거나 윗사람과 충돌하기 쉽습니다. 직장인은 이직이나 독립을 고려하게 되며, 사업가는 혁신적인 아이디어로 변화를 시도합니다.',
      career:
        '기존 직장에서의 갈등이 심해질 수 있으며, 이직이나 전직을 고려하게 됩니다. 창의적 분야, 프리랜서, 예술 관련 직종에서는 크게 성공할 수 있습니다. 기술직이나 전문직으로의 전환도 좋습니다. 다만 상사와의 불화에 주의하세요.',
      relationship:
        '말이 날카로워져 주변 사람들과 마찰이 생기기 쉽습니다. 특히 윗사람이나 배우자와의 갈등에 주의하세요. 자신의 재능을 인정받고 싶은 욕구가 강해지므로, 겸손함을 잃지 않도록 노력하세요.',
      health:
        '신경성 질환과 스트레스에 주의하세요. 과도한 두뇌 활동으로 인한 두통, 불면증이 올 수 있습니다. 명상이나 요가 등으로 마음의 안정을 찾으세요.',
    },
    편재: {
      name: '편재(偏財)',
      rating: '길',
      description:
        '횡재수와 사업운이 강하게 들어오는 시기입니다. 투자, 투기, 사업 확장에서 큰 이익을 볼 수 있으며, 사교성이 좋아져 폭넓은 인맥을 형성합니다. 아버지와의 인연이 중요해지며, 남성의 경우 이성 인연이 많아집니다. 유흥이나 향락에 빠지기 쉬우니 절제가 필요합니다. 큰 돈이 들어왔다 나가는 시기입니다.',
      career:
        '사업 확장이나 투자에 유리한 시기입니다. 부동산, 주식, 무역 등에서 큰 수익을 올릴 수 있습니다. 영업직, 자영업, 유통업에서 특히 좋은 성과를 거둡니다. 다만 지나친 욕심은 금물이며, 리스크 관리에 신경 쓰세요.',
      relationship:
        '사교 범위가 크게 넓어지며, 다양한 사람들과 교류합니다. 남성은 여성과의 인연이 많아지며, 로맨스가 풍부해집니다. 다만 바람기에 주의하고, 가정을 소홀히 하지 않도록 하세요.',
      health:
        '유흥과 과음에 주의하세요. 간과 위장 건강을 챙기고, 불규칙한 생활 패턴을 바로잡아야 합니다. 활동량이 많아지므로 충분한 영양 보충이 필요합니다.',
    },
    정재: {
      name: '정재(正財)',
      rating: '대길',
      description:
        '안정적인 재물 운이 들어오는 최고의 시기입니다. 정당한 노력의 대가로 재산이 늘어나며, 직장에서의 승진이나 사업의 안정적 성장이 기대됩니다. 가정이 화목해지고, 배우자와의 관계가 좋아집니다. 부동산 매매, 저축, 장기 투자에 적합한 시기이며, 금전적으로 가장 안정된 기운을 누릴 수 있습니다.',
      career:
        '꾸준한 수입 증가와 재산 축적이 이루어지는 시기입니다. 직장인은 급여 인상이나 보너스를 받을 수 있으며, 사업가는 안정적인 매출 성장을 경험합니다. 부동산 투자, 저축, 보험 등 안정적 재테크가 유리합니다.',
      relationship:
        '배우자나 연인과의 관계가 매우 좋아지며, 미혼자는 좋은 짝을 만날 가능성이 높습니다. 가정이 화목하고, 금전적으로도 풍요로워 대인관계가 원만해집니다.',
      health:
        '전반적으로 건강운이 좋습니다. 안정된 마음 상태가 체력에도 긍정적인 영향을 줍니다. 다만 편안함에 취해 운동을 게을리 하지 않도록 주의하세요.',
    },
    편관: {
      name: '편관(偏官)',
      rating: '흉',
      description:
        '칠살(七殺)이라고도 불리며, 강한 압력과 시련이 따르는 시기입니다. 직장에서의 스트레스, 법적 분쟁, 건강 문제 등이 발생할 수 있습니다. 그러나 이 어려움을 잘 극복하면 큰 권력과 지위를 얻을 수 있습니다. 군인, 경찰, 검찰 등 권력 기관과 인연이 있으며, 리더십이 강하게 발휘되는 시기이기도 합니다.',
      career:
        '직장에서의 압박과 스트레스가 심해집니다. 상사와의 갈등, 부서 이동, 해고 등의 위기가 올 수 있으나, 이를 극복하면 오히려 승진의 기회가 됩니다. 공무원이나 법조계에서는 유리할 수 있습니다. 사업가는 관공서 문제에 주의하세요.',
      relationship:
        '권위적이고 강압적인 사람과의 인연이 생깁니다. 직장 상사나 관공서와의 마찰에 주의하세요. 여성의 경우 강한 남성과의 인연이 있으나, 폭력적이거나 지배적인 관계에 주의해야 합니다.',
      health:
        '사고, 수술, 급성 질환에 주의하세요. 스트레스로 인한 혈압 상승, 심장 문제가 생길 수 있습니다. 안전에 각별히 신경 쓰고, 위험한 활동은 자제하세요.',
    },
    정관: {
      name: '정관(正官)',
      rating: '대길',
      description:
        '명예, 승진, 사회적 지위가 상승하는 최고의 시기입니다. 직장에서의 인정과 승진이 이루어지며, 사회적으로 존경받는 위치에 오를 수 있습니다. 법과 질서를 중시하게 되며, 도덕적이고 품위 있는 생활을 하게 됩니다. 공직자나 대기업 직장인에게 특히 유리한 시기이며, 안정적이고 체계적인 삶을 영위합니다.',
      career:
        '승진, 합격, 자격증 취득 등 공적인 성과가 빛나는 시기입니다. 공무원 시험, 승진 심사, 자격 시험에 합격할 가능성이 높습니다. 직장에서의 인정과 신뢰가 높아지며, 안정적인 직위를 확보합니다.',
      relationship:
        '격식 있고 예의 바른 관계가 형성됩니다. 사회적으로 인정받는 사람들과의 교류가 늘어나며, 여성의 경우 좋은 배우자를 만날 수 있습니다. 가정에서도 질서와 화목이 유지됩니다.',
      health:
        '전반적으로 건강하나, 과도한 업무로 인한 피로에 주의하세요. 규칙적인 생활 패턴이 건강을 지키는 열쇠입니다. 목, 어깨 결림에 유의하세요.',
    },
    편인: {
      name: '편인(偏印)',
      rating: '보통',
      description:
        '학문적 탐구와 영적 성장이 이루어지는 시기입니다. 비정통적인 학문, 종교, 철학, 예술에 관심이 높아지며, 직관력과 영감이 풍부해집니다. 그러나 현실적인 문제에는 소홀해지기 쉽고, 고독감을 느낄 수 있습니다. 의약, 종교, 예술, IT 분야에서 특별한 재능을 발휘하며, 어머니와의 인연에 변화가 올 수 있습니다.',
      career:
        '전문 기술이나 특수한 재능을 살리는 직업에서 성과를 거둡니다. IT, 의약, 예술, 종교, 철학 분야에서 유리합니다. 다만 안정적인 직장에서는 답답함을 느끼며 변화를 추구합니다. 부동산이나 재테크보다는 자기계발에 투자하세요.',
      relationship:
        '고독감이 깊어지며, 홀로 있는 시간이 많아집니다. 깊이 있는 소수의 관계를 선호하게 되며, 영적이거나 학문적인 교류가 늘어납니다. 어머니와의 관계에 변화가 올 수 있습니다.',
      health:
        '정신 건강에 주의하세요. 우울증, 불면증, 강박증 등 심리적 문제가 생길 수 있습니다. 규칙적인 생활과 사회 활동 참여가 도움이 됩니다. 소화기 건강도 챙기세요.',
    },
    정인: {
      name: '정인(正印)',
      rating: '길',
      description:
        '학업운과 시험운이 최고로 강해지는 시기입니다. 학문적 성취, 자격증 취득, 학위 획득에 유리하며, 어른이나 스승의 도움을 받게 됩니다. 어머니의 사랑과 보살핌이 느껴지며, 인자하고 포용적인 기운에 둘러싸입니다. 부동산이나 문서 관련 일이 잘 풀리며, 계약이나 인허가에서 좋은 결과를 얻습니다.',
      career:
        '학업, 연구, 교육 분야에서 큰 성과를 거둡니다. 자격증이나 학위 취득에 유리하며, 부동산 계약이나 문서 관련 업무가 잘 풀립니다. 직장에서는 윗사람의 신임을 얻어 안정적인 위치를 확보합니다.',
      relationship:
        '어른이나 스승의 도움을 많이 받으며, 감사한 인연이 생깁니다. 어머니와의 관계가 좋아지고, 연장자의 후원을 받습니다. 대인관계에서 신뢰와 존경을 얻습니다.',
      health:
        '전반적으로 건강하며, 마음이 안정되는 시기입니다. 다만 편안함에 취해 나태해지지 않도록 주의하세요. 적당한 운동과 활동으로 활력을 유지하세요.',
    },
  };

  // 일간별 성격 풀이
  private 일간풀이: Record<
    string,
    {
      element: string;
      name: string;
      hanja: string;
      personality: string[];
      strengths: string[];
      weaknesses: string[];
    }
  > = {
    갑: {
      element: '목',
      name: '갑목',
      hanja: '甲木',
      personality: [
        '큰 나무와 같이 곧고 정직한 성품을 지녔습니다.',
        '리더십이 강하고 진취적인 기상이 있습니다.',
        '자존심이 강하고 의지가 굳건합니다.',
        '새로운 일을 개척하는 것을 좋아합니다.',
      ],
      strengths: ['리더십', '정직함', '진취성', '책임감'],
      weaknesses: ['고집', '융통성 부족', '독선적 경향'],
    },
    을: {
      element: '목',
      name: '을목',
      hanja: '乙木',
      personality: [
        '덩굴이나 풀과 같이 유연하고 적응력이 뛰어납니다.',
        '온화하고 부드러운 성품으로 사람들과 잘 어울립니다.',
        '예술적 감각이 뛰어나고 섬세합니다.',
        '인내심이 강하고 끈기가 있습니다.',
      ],
      strengths: ['적응력', '유연성', '예술성', '인내심'],
      weaknesses: ['우유부단', '의존적 경향', '소심함'],
    },
    병: {
      element: '화',
      name: '병화',
      hanja: '丙火',
      personality: [
        '태양과 같이 밝고 열정적인 성품입니다.',
        '활발하고 사교적이며 표현력이 뛰어납니다.',
        '정의감이 강하고 불의를 보면 참지 못합니다.',
        '낙천적이고 긍정적인 에너지가 넘칩니다.',
      ],
      strengths: ['열정', '사교성', '표현력', '정의감'],
      weaknesses: ['성급함', '과시욕', '감정 기복'],
    },
    정: {
      element: '화',
      name: '정화',
      hanja: '丁火',
      personality: [
        '촛불이나 등불과 같이 은은하고 따뜻한 성품입니다.',
        '섬세하고 감수성이 풍부합니다.',
        '내면의 열정이 강하고 집중력이 뛰어납니다.',
        '예의 바르고 배려심이 깊습니다.',
      ],
      strengths: ['섬세함', '집중력', '배려심', '창의성'],
      weaknesses: ['예민함', '걱정 많음', '내성적'],
    },
    무: {
      element: '토',
      name: '무토',
      hanja: '戊土',
      personality: [
        '큰 산이나 대지와 같이 믿음직하고 듬직합니다.',
        '포용력이 크고 신뢰감을 줍니다.',
        '안정적이고 중후한 성품입니다.',
        '책임감이 강하고 의리가 있습니다.',
      ],
      strengths: ['포용력', '신뢰성', '안정감', '책임감'],
      weaknesses: ['우둔함', '변화에 둔감', '고집'],
    },
    기: {
      element: '토',
      name: '기토',
      hanja: '己土',
      personality: [
        '논밭의 흙과 같이 만물을 키우는 성품입니다.',
        '온순하고 겸손하며 봉사 정신이 있습니다.',
        '실속 있고 현실적인 판단력이 있습니다.',
        '꼼꼼하고 세심한 면이 있습니다.',
      ],
      strengths: ['겸손', '실속', '봉사정신', '세심함'],
      weaknesses: ['소심함', '결단력 부족', '자기주장 약함'],
    },
    경: {
      element: '금',
      name: '경금',
      hanja: '庚金',
      personality: [
        '강철이나 바위와 같이 강인하고 결단력이 있습니다.',
        '정의롭고 원칙을 중시합니다.',
        '솔직하고 직설적인 화법을 구사합니다.',
        '승부욕이 강하고 도전정신이 있습니다.',
      ],
      strengths: ['결단력', '정의감', '솔직함', '추진력'],
      weaknesses: ['냉정함', '과격함', '타협 부족'],
    },
    신: {
      element: '금',
      name: '신금',
      hanja: '辛金',
      personality: [
        '보석이나 귀금속과 같이 섬세하고 예리합니다.',
        '완벽주의 성향이 있고 미적 감각이 뛰어납니다.',
        '자존심이 강하고 품위를 중시합니다.',
        '날카로운 분석력과 판단력이 있습니다.',
      ],
      strengths: ['섬세함', '분석력', '미적 감각', '품위'],
      weaknesses: ['예민함', '까다로움', '비판적'],
    },
    임: {
      element: '수',
      name: '임수',
      hanja: '壬水',
      personality: [
        '큰 강이나 바다와 같이 넓고 깊은 성품입니다.',
        '지혜롭고 총명하며 포용력이 있습니다.',
        '활동적이고 진취적인 기상이 있습니다.',
        '임기응변에 능하고 적응력이 뛰어납니다.',
      ],
      strengths: ['지혜', '포용력', '적응력', '창의성'],
      weaknesses: ['변덕', '산만함', '무절제'],
    },
    계: {
      element: '수',
      name: '계수',
      hanja: '癸水',
      personality: [
        '이슬이나 샘물과 같이 맑고 순수한 성품입니다.',
        '직관력이 뛰어나고 영감이 풍부합니다.',
        '섬세하고 감수성이 예민합니다.',
        '인내심이 강하고 꾸준히 노력합니다.',
      ],
      strengths: ['직관력', '순수함', '인내심', '통찰력'],
      weaknesses: ['소심함', '우울함', '폐쇄적'],
    },
  };

  calculate(request: SajuRequest): Saju {
    const { name, birthDate, birthTime, gender } = request;
    const [year, month, day] = birthDate.split('-').map(Number);
    const [hour] = birthTime.split(':').map(Number);

    const saju = new Saju();
    saju.name = name;
    saju.birthDate = birthDate;
    saju.birthTime = birthTime;
    saju.gender = gender || 'male';
    saju.yearPillar = this.calculateYearPillar(year);
    saju.monthPillar = this.calculateMonthPillar(year, month);
    saju.dayPillar = this.calculateDayPillar(year, month, day);
    saju.timePillar = this.calculateTimePillar(saju.dayPillar, hour);
    saju.interpretation = this.generateInterpretation(saju);

    return saju;
  }

  private calculateYearPillar(year: number): Pillar {
    const 천간Index = (year - 4) % 10;
    const 지지Index = (year - 4) % 12;
    return this.createPillar(천간Index, 지지Index);
  }

  private calculateMonthPillar(year: number, month: number): Pillar {
    const 년천간Index = (year - 4) % 10;
    const 월지지Index = month % 12;
    const 월간시작 = [2, 4, 6, 8, 0, 2, 4, 6, 8, 0];
    const 월천간Index = (월간시작[년천간Index] + ((month + 10) % 12)) % 10;
    return this.createPillar(월천간Index, 월지지Index);
  }

  private calculateDayPillar(year: number, month: number, day: number): Pillar {
    const baseDate = new Date(1900, 0, 1);
    const targetDate = new Date(year, month - 1, day);
    const diffDays = Math.round(
      (targetDate.getTime() - baseDate.getTime()) / (1000 * 60 * 60 * 24),
    );
    const 천간Index = ((diffDays % 10) + 10) % 10;
    const 지지Index = (((diffDays + 10) % 12) + 12) % 12;
    return this.createPillar(천간Index, 지지Index);
  }

  private calculateTimePillar(dayPillar: Pillar, hour: number): Pillar {
    let 지지Index = 0;
    if (hour === 23 || hour === 0) {
      지지Index = 0;
    } else {
      지지Index = Math.floor((hour + 1) / 2);
    }
    const 일천간Index = this.천간.indexOf(dayPillar.천간);
    const 시간시작 = [0, 2, 4, 6, 8, 0, 2, 4, 6, 8];
    const 천간Index = (시간시작[일천간Index] + 지지Index) % 10;
    return this.createPillar(천간Index, 지지Index);
  }

  private createPillar(천간Index: number, 지지Index: number): Pillar {
    const pillar = new Pillar();
    pillar.천간 = this.천간[천간Index];
    pillar.지지 = this.지지[지지Index];
    pillar.천간한자 = this.천간한자[천간Index];
    pillar.지지한자 = this.지지한자[지지Index];
    pillar.오행 = `${this.천간오행[천간Index]}/${this.지지오행[지지Index]}`;
    return pillar;
  }

  // ===== 십성 계산 =====
  private get십성(일간: string, 대상천간: string): string {
    const 일간Index = this.천간.indexOf(일간);
    const 대상Index = this.천간.indexOf(대상천간);
    const 일간오행 = this.천간오행[일간Index];
    const 대상오행 = this.천간오행[대상Index];
    const 일간음양 = 일간Index % 2; // 0=양, 1=음
    const 대상음양 = 대상Index % 2;
    const 동음양 = 일간음양 === 대상음양;

    const 일행 = this.오행목록.indexOf(일간오행);
    const 대행 = this.오행목록.indexOf(대상오행);

    if (일행 === 대행) return 동음양 ? '비견' : '겁재';
    if ((일행 + 1) % 5 === 대행) return 동음양 ? '식신' : '상관';
    if ((일행 + 2) % 5 === 대행) return 동음양 ? '편재' : '정재';
    if ((일행 + 3) % 5 === 대행) return 동음양 ? '편관' : '정관';
    if ((일행 + 4) % 5 === 대행) return 동음양 ? '편인' : '정인';
    return '비견';
  }

  // ===== 대운 계산 =====
  private calculateMajorCycles(saju: Saju): MajorCycle[] {
    const [year, month, day] = saju.birthDate.split('-').map(Number);
    const 년천간Index = this.천간.indexOf(saju.yearPillar.천간);
    const isMale = saju.gender === 'male';
    const is양간 = 년천간Index % 2 === 0;

    // 순행: 양남음녀, 역행: 음남양녀
    const isForward = (is양간 && isMale) || (!is양간 && !isMale);

    // 대운 시작 나이 계산
    const startAge = this.calculateStartAge(year, month, day, isForward);

    // 월주 기준 대운 간지 계산
    const 월천간Index = this.천간.indexOf(saju.monthPillar.천간);
    const 월지지Index = this.지지.indexOf(saju.monthPillar.지지);
    const 일간 = saju.dayPillar.천간;

    const cycles: MajorCycle[] = [];
    for (let i = 1; i <= 8; i++) {
      const direction = isForward ? i : -i;
      const 천간Index = (((월천간Index + direction) % 10) + 10) % 10;
      const 지지Index = (((월지지Index + direction) % 12) + 12) % 12;
      const pillar = this.createPillar(천간Index, 지지Index);
      const 십성 = this.get십성(일간, this.천간[천간Index]);
      const 해석 = this.십성해석[십성];

      const cycle = new MajorCycle();
      cycle.startAge = startAge + (i - 1) * 10;
      cycle.endAge = cycle.startAge + 9;
      cycle.pillar = pillar;
      cycle.rating = 해석.rating;

      const adapted = this.adaptForAge(해석, cycle.startAge, cycle.endAge);
      cycle.description = `[${해석.name}] ${adapted.description}`;
      cycle.career = adapted.career;
      cycle.relationship = adapted.relationship;
      cycle.health = adapted.health;
      cycles.push(cycle);
    }

    return cycles;
  }

  /** 나이대에 맞게 대운 해석을 변환 */
  private adaptForAge(
    해석: {
      name: string;
      rating: string;
      description: string;
      career: string;
      relationship: string;
      health: string;
    },
    startAge: number,
    endAge: number,
  ): {
    description: string;
    career: string;
    relationship: string;
    health: string;
  } {
    // 유아~초등 (0-12세)
    if (endAge <= 12) {
      return this.adaptChild(해석);
    }
    // 청소년 (13-19세)
    if (startAge <= 19 && endAge <= 22) {
      return this.adaptTeen(해석);
    }
    // 성인 - 원본 그대로
    return {
      description: 해석.description,
      career: 해석.career,
      relationship: 해석.relationship,
      health: 해석.health,
    };
  }

  private adaptChild(해석: {
    name: string;
    rating: string;
    description: string;
  }): {
    description: string;
    career: string;
    relationship: string;
    health: string;
  } {
    const ratingMap: Record<
      string,
      {
        description: string;
        career: string;
        relationship: string;
        health: string;
      }
    > = {
      대길: {
        description:
          '가정 환경이 안정되고 부모의 사랑을 듬뿍 받는 시기입니다. 밝고 건강하게 자라며, 타고난 재능의 싹이 보이기 시작합니다. 유복한 환경에서 좋은 습관과 기초를 다지게 됩니다.',
        career:
          '학습 능력이 뛰어나고 새로운 것을 빠르게 익힙니다. 다양한 체험과 교육의 기회가 주어지며, 소질이 일찍 드러나 특기 교육을 시작하기 좋습니다.',
        relationship:
          '부모, 형제와의 관계가 원만하고 친구들 사이에서 인기가 많습니다. 사교성이 좋아 단체생활에 잘 적응하며, 밝은 성격으로 주변에 긍정적인 영향을 줍니다.',
        health:
          '전반적으로 건강하게 성장합니다. 활동적이고 에너지가 넘치며, 큰 병치레 없이 튼튼하게 자랍니다. 야외 놀이와 운동을 통해 체력을 기르기 좋은 시기입니다.',
      },
      길: {
        description:
          '순탄하고 평화로운 어린 시절을 보냅니다. 부모의 보살핌 아래 안정적으로 성장하며, 감수성이 풍부하고 호기심이 왕성한 시기입니다. 배움에 대한 즐거움을 알아가게 됩니다.',
        career:
          '호기심이 많아 여러 분야에 관심을 보이며, 학교 공부에 흥미를 느낍니다. 독서나 예체능 활동에서 재능을 보이기 시작하며, 집중력이 점차 좋아집니다.',
        relationship:
          '온순하고 착한 성격으로 어른들에게 사랑받습니다. 친구 관계가 원만하고, 선생님의 관심과 격려를 받기 쉬운 시기입니다.',
        health:
          '대체로 건강하나, 계절 변화에 따른 감기나 소아 질환에 주의하세요. 편식하지 않도록 식습관을 잡아주는 것이 중요합니다.',
      },
      보통: {
        description:
          '평범하지만 안정적인 어린 시절입니다. 또래 아이들과 비슷한 성장 과정을 거치며, 가정환경에 따라 성격이 형성되는 시기입니다. 부모의 양육 방식이 큰 영향을 미칩니다.',
        career:
          '학습에 대한 흥미가 고르게 나타나며, 특별히 두각을 나타내는 분야가 서서히 드러납니다. 꾸준한 학습 습관을 들이는 것이 이후 성장에 큰 도움이 됩니다.',
        relationship:
          '형제나 또래 친구들과의 관계에서 사회성을 배우는 시기입니다. 때로 다툼이 있지만 이를 통해 배려와 양보를 배워갑니다.',
        health:
          '성장기에 맞는 충분한 영양과 수면이 중요합니다. 과도한 학습이나 전자기기 사용에 주의하고, 바른 자세와 규칙적인 생활 리듬을 잡아주세요.',
      },
      흉: {
        description:
          '가정 환경의 변화나 잦은 이사 등으로 불안정한 시기가 있을 수 있습니다. 예민하고 내성적인 성향이 나타날 수 있으나, 부모의 관심과 사랑으로 충분히 극복할 수 있습니다.',
        career:
          '학습에 집중하기 어려운 환경이 조성될 수 있으나, 위기를 통해 독립심과 적응력이 일찍 길러집니다. 아이의 정서적 안정에 특히 신경 써야 합니다.',
        relationship:
          '낯가림이 있거나 또래 관계에서 어려움을 겪을 수 있습니다. 부모가 사회성 발달을 위한 기회를 만들어주는 것이 좋습니다.',
        health:
          '체질이 약하거나 잔병치레가 있을 수 있습니다. 면역력 강화에 신경 쓰고, 알레르기나 아토피 등 소아 질환 관리에 주의하세요.',
      },
      대흉: {
        description:
          '가정의 어려움이나 환경 변화로 힘든 유년기를 보낼 수 있습니다. 부모와 일시적으로 떨어져 지내거나, 가정의 경제적 어려움이 있을 수 있습니다. 그러나 이런 경험이 강한 정신력의 밑거름이 됩니다.',
        career:
          '학업 환경이 불안정할 수 있으나, 역경 속에서 조숙하게 성장합니다. 일찍 세상을 배우며, 이 경험이 나중에 큰 힘이 됩니다.',
        relationship:
          '부모의 부재나 가정 불화로 정서적 안정이 필요한 시기입니다. 주변 어른(조부모, 친척, 선생님)의 따뜻한 관심이 큰 도움이 됩니다.',
        health:
          '스트레스에 취약하므로 심리적 안정을 최우선으로 챙겨야 합니다. 체력이 약할 수 있으니, 영양 보충과 규칙적인 생활이 중요합니다.',
      },
    };
    return ratingMap[해석.rating] || ratingMap['보통'];
  }

  private adaptTeen(해석: {
    name: string;
    rating: string;
    description: string;
  }): {
    description: string;
    career: string;
    relationship: string;
    health: string;
  } {
    const ratingMap: Record<
      string,
      {
        description: string;
        career: string;
        relationship: string;
        health: string;
      }
    > = {
      대길: {
        description:
          '학업운이 크게 상승하고 진로가 뚜렷해지는 시기입니다. 시험운이 좋아 원하는 학교에 진학할 가능성이 높으며, 재능이 빛을 발하는 때입니다. 자신감이 넘치고 목표의식이 뚜렷해집니다.',
        career:
          '성적이 크게 오르거나 대회 수상 등 학업적 성과가 돋보입니다. 진로 방향이 명확해지며, 멘토나 좋은 선생님을 만나 큰 도움을 받을 수 있습니다.',
        relationship:
          '친구 관계가 원만하고, 선후배 사이에서 리더 역할을 합니다. 좋은 친구들과 함께 성장하며, 첫사랑의 설렘을 경험할 수도 있습니다.',
        health:
          '에너지가 넘치고 활동적인 시기입니다. 운동이나 체육 활동에서 두각을 나타내며, 체력이 좋습니다. 충분한 수면과 올바른 식습관이 성장 발육에 중요합니다.',
      },
      길: {
        description:
          '안정적으로 학업에 집중할 수 있는 시기입니다. 새로운 관심 분야가 생기고, 미래에 대한 꿈이 구체화됩니다. 어른들의 지지와 격려 속에 자존감이 높아집니다.',
        career:
          '학습 의욕이 높고 꾸준히 노력하면 좋은 결과를 얻습니다. 예체능이나 특기 활동에서 실력이 늘어나며, 진학이나 진로 선택에서 좋은 기회가 옵니다.',
        relationship:
          '또래 관계가 깊어지고, 우정이 돈독해지는 시기입니다. 동아리나 학교 활동을 통해 소중한 인연을 맺으며, 선생님과의 관계도 좋습니다.',
        health:
          '성장기이므로 영양 균형이 중요합니다. 공부에 집중하느라 운동을 게을리 하지 않도록 하고, 시력 관리에 신경 쓰세요.',
      },
      보통: {
        description:
          '사춘기의 방황과 성장통을 겪는 시기입니다. 자아를 찾아가는 과정에서 내적 갈등이 있을 수 있으나, 이는 건강한 성장의 자연스러운 과정입니다.',
        career:
          '학업에 흥미를 잃었다 다시 찾기를 반복하며, 진로에 대한 고민이 깊어집니다. 다양한 경험을 통해 자신에게 맞는 길을 찾아가는 시기입니다.',
        relationship:
          '또래 집단의 영향을 많이 받으며, 소속감과 정체성을 탐색합니다. 부모와의 갈등이 있을 수 있으나 소통으로 풀어갈 수 있습니다.',
        health:
          '사춘기 호르몬 변화로 인한 피부 트러블이나 감정 기복에 주의하세요. 규칙적인 운동과 충분한 수면이 정서 안정에 도움이 됩니다.',
      },
      흉: {
        description:
          '학업 스트레스나 교우 관계에서 어려움을 겪을 수 있는 시기입니다. 반항심이 강해지거나 진로에 대한 불안이 커질 수 있으나, 주변의 이해와 지지가 있으면 극복할 수 있습니다.',
        career:
          '학업 성적이 기대에 못 미치거나, 시험에서 실력 발휘가 어려울 수 있습니다. 조급해하지 말고 기초를 다지는 데 집중하면 이후 큰 성과를 거둘 수 있습니다.',
        relationship:
          '친구 관계에서 갈등을 경험하거나 왕따 문제에 주의해야 합니다. 부모와의 소통이 줄어들 수 있으니, 대화 시간을 의식적으로 갖는 것이 좋습니다.',
        health:
          '스트레스로 인한 두통, 불면, 소화 장애에 주의하세요. 극심한 학업 압박은 심리 건강에 해로우니, 취미 활동이나 운동으로 스트레스를 해소하세요.',
      },
      대흉: {
        description:
          '큰 시련이나 환경 변화를 겪는 시기로, 전학, 가정 문제, 학업 중단 등의 위기가 올 수 있습니다. 그러나 이 시기의 어려움은 인생을 단단하게 만드는 밑거름이 됩니다.',
        career:
          '학업 환경이 크게 흔들릴 수 있으나, 역경을 통해 진정으로 하고 싶은 일을 발견하게 됩니다. 비정규적인 경로에서 오히려 재능을 발견할 수 있습니다.',
        relationship:
          '고립감을 느끼거나 주변과 단절될 수 있습니다. 신뢰할 수 있는 어른이나 상담사의 도움이 필요하며, 한두 명이라도 진심 어린 관계가 큰 위안이 됩니다.',
        health:
          '심리적 안정이 가장 중요합니다. 극단적인 생각에 빠지지 않도록 주변의 관심이 필요하며, 규칙적인 생활과 운동이 큰 도움이 됩니다.',
      },
    };
    return ratingMap[해석.rating] || ratingMap['보통'];
  }

  private calculateStartAge(
    year: number,
    month: number,
    day: number,
    isForward: boolean,
  ): number {
    // 현재 월의 절입일과 다음/이전 절입일 찾기
    const currentIdx = this.절입일.findIndex((j) => j.month === month);
    const current절입 = this.절입일[currentIdx];

    let daysDiff: number;
    if (isForward) {
      // 순행: 생일 → 다음 절입일
      const nextIdx = (currentIdx + 1) % 12;
      const next절입 = this.절입일[nextIdx];
      const nextMonth = next절입.month;
      const nextYear = nextMonth <= month ? year + 1 : year;
      const birth = new Date(year, month - 1, day);
      const nextDate = new Date(nextYear, nextMonth - 1, next절입.day);
      daysDiff = Math.round((nextDate.getTime() - birth.getTime()) / 86400000);
    } else {
      // 역행: 생일 → 현재 월 절입일
      const birth = new Date(year, month - 1, day);
      const currentDate = new Date(
        year,
        current절입.month - 1,
        current절입.day,
      );
      daysDiff = Math.round(
        (birth.getTime() - currentDate.getTime()) / 86400000,
      );
    }

    // 3일 = 1년, 반올림
    return Math.max(1, Math.round(daysDiff / 3));
  }

  // ===== 신강/신약 판단 =====
  private analyzeDestiny(saju: Saju): DestinyResult {
    const 일간 = saju.dayPillar.천간;
    const 일간Index = this.천간.indexOf(일간);
    const 일간오행 = this.천간오행[일간Index];
    const 일행 = this.오행목록.indexOf(일간오행);

    // 일간을 생하는 오행 (인성) 과 같은 오행 (비겁) = 일간을 돕는 세력
    const 생아오행 = this.오행목록[(일행 + 4) % 5]; // 나를 생하는 오행
    const 동아오행 = 일간오행; // 나와 같은 오행

    // 전체 8글자에서 돕는 오행 세기
    const pillars = [
      saju.yearPillar,
      saju.monthPillar,
      saju.dayPillar,
      saju.timePillar,
    ];
    let helpScore = 0;
    let totalCount = 0;

    pillars.forEach((pillar) => {
      const [천간오행, 지지오행] = pillar.오행.split('/');
      [천간오행, 지지오행].forEach((oh) => {
        totalCount++;
        if (oh === 동아오행 || oh === 생아오행) {
          helpScore++;
        }
      });
    });

    // 월지의 영향력이 가장 큼 (계절의 왕)
    const 월지오행 = saju.monthPillar.오행.split('/')[1];
    if (월지오행 === 동아오행 || 월지오행 === 생아오행) {
      helpScore += 1; // 월지 보너스
    }

    // 0-100 점수화 (helpScore / (totalCount+1) 기준)
    const score = Math.round((helpScore / (totalCount + 1)) * 100);
    const type = score >= 50 ? '신강(身强)' : '신약(身弱)';

    // 용신/기신 결정
    let 용신: string;
    let 기신: string;

    if (score >= 50) {
      // 신강 → 설기가 필요: 식상(내가 생하는 것), 재성(내가 극하는 것), 관성(나를 극하는 것)
      const 식상오행 = this.오행목록[(일행 + 1) % 5];
      const 재성오행 = this.오행목록[(일행 + 2) % 5];
      용신 = `${식상오행}(${this.오행한자(식상오행)}), ${재성오행}(${this.오행한자(재성오행)})`;
      기신 = `${동아오행}(${this.오행한자(동아오행)}), ${생아오행}(${this.오행한자(생아오행)})`;
    } else {
      // 신약 → 생조가 필요: 인성(나를 생하는 것), 비겁(나와 같은 것)
      용신 = `${생아오행}(${this.오행한자(생아오행)}), ${동아오행}(${this.오행한자(동아오행)})`;
      const 극아오행 = this.오행목록[(일행 + 3) % 5];
      const 재성오행 = this.오행목록[(일행 + 2) % 5];
      기신 = `${극아오행}(${this.오행한자(극아오행)}), ${재성오행}(${this.오행한자(재성오행)})`;
    }

    return { score, type, 용신, 기신 };
  }

  private 오행한자(oh: string): string {
    const map: Record<string, string> = {
      목: '木',
      화: '火',
      토: '土',
      금: '金',
      수: '水',
    };
    return map[oh] || oh;
  }

  // ===== 총운 생성 =====
  private generateTotalFortune(
    saju: Saju,
    fiveElements: FiveElementsAnalysis,
    majorCycles: MajorCycle[],
  ): TotalFortune {
    const fortune = new TotalFortune();
    const destiny = this.analyzeDestiny(saju);
    const 일간 = saju.dayPillar.천간;
    const 일간Data = this.일간풀이[일간];
    const gender = saju.gender === 'male' ? '남성' : '여성';

    fortune.destinyNumber = destiny.score;
    fortune.destinyType = destiny.type;
    fortune.coreElement = destiny.용신;
    fortune.avoidElement = destiny.기신;

    // 총운 요약
    fortune.summary = this.generateSummary(
      saju,
      destiny,
      일간Data,
      fiveElements,
    );

    // 인생 흐름
    fortune.lifePath = this.generateLifePath(saju, majorCycles, 일간Data);

    // 최고/주의 시기 — 대길 우선, 최대 2개만 선별
    const ratingScore = { '대길': 2, '길': 1, '보통': 0, '흉': -1, '대흉': -2 };
    const sortedByBest = [...majorCycles]
      .sort((a, b) => (ratingScore[b.rating] || 0) - (ratingScore[a.rating] || 0));
    const sortedByWorst = [...majorCycles]
      .sort((a, b) => (ratingScore[a.rating] || 0) - (ratingScore[b.rating] || 0));

    const peakCycles = sortedByBest
      .filter((c) => c.rating === '대길' || c.rating === '길')
      .slice(0, 2);
    const cautionCycles = sortedByWorst
      .filter((c) => c.rating === '흉' || c.rating === '대흉')
      .slice(0, 2);

    fortune.peakPeriods =
      peakCycles.length > 0
        ? peakCycles
            .map(
              (c) =>
                `${c.startAge}~${c.endAge}세 (${c.pillar.천간한자}${c.pillar.지지한자} ${c.pillar.천간}${c.pillar.지지} 대운)`,
            )
            .join(', ') +
          '. 이 시기에 적극적으로 기회를 잡으면 인생의 전환점이 될 수 있습니다. 사업 확장, 투자, 이직 등 중요한 결정을 이 시기에 하면 좋은 결과를 얻을 가능성이 높습니다.'
        : '전반적으로 고르게 운이 분포되어 있어, 꾸준한 노력이 중요합니다.';

    fortune.cautionPeriods =
      cautionCycles.length > 0
        ? cautionCycles
            .map(
              (c) =>
                `${c.startAge}~${c.endAge}세 (${c.pillar.천간한자}${c.pillar.지지한자} ${c.pillar.천간}${c.pillar.지지} 대운)`,
            )
            .join(', ') +
          '. 이 시기에는 무리한 도전보다 내실을 다지고 안정을 추구하는 것이 좋습니다. 건강 관리와 인간관계에 특히 신경 쓰세요.'
        : '특별히 주의할 시기는 없으나, 항상 겸손함과 절제를 유지하세요.';

    // 재물운
    fortune.wealth = this.generateWealthFortune(saju, destiny, fiveElements);

    // 연애/결혼운
    fortune.love = this.generateLoveFortune(saju, destiny, gender);

    // 사업/직업운
    fortune.careerPath = this.generateCareerPathFortune(
      saju,
      destiny,
      일간Data,
    );

    // 가정운
    fortune.familyFortune = this.generateFamilyFortune(saju, fiveElements);

    return fortune;
  }

  private generateSummary(
    saju: Saju,
    destiny: DestinyResult,
    일간Data: DayMasterData,
    _fiveElements: FiveElementsAnalysis,
  ): string {
    const parts: string[] = [];
    const gender = saju.gender === 'male' ? '남성' : '여성';

    parts.push(
      `${saju.name}님은 ${일간Data.hanja}(${일간Data.name}) 일간의 ${gender}으로, ${destiny.type}의 사주를 타고났습니다.`,
    );

    if (destiny.score >= 60) {
      parts.push(
        `신강도 ${destiny.score}점으로 자아가 매우 강하며, 독립적이고 주체적인 삶을 살아갑니다. 자신의 의지대로 인생을 개척해나가는 힘이 있으며, 리더십과 추진력이 뛰어납니다. 다만, 주변과의 조화를 이루는 것이 인생의 과제입니다.`,
      );
    } else if (destiny.score >= 50) {
      parts.push(
        `신강도 ${destiny.score}점으로 적당히 강한 자아를 가지고 있습니다. 자기 주장도 하면서 주변과의 조화도 이룰 수 있는 균형 잡힌 성향입니다. 이 균형을 잘 유지하면 안정적인 성공을 거둘 수 있습니다.`,
      );
    } else if (destiny.score >= 40) {
      parts.push(
        `신강도 ${destiny.score}점으로 약간 신약한 편입니다. 섬세하고 감수성이 풍부하며, 주변 환경의 영향을 많이 받습니다. 귀인의 도움을 잘 받아들이고, 자신을 도와주는 환경을 만드는 것이 중요합니다.`,
      );
    } else {
      parts.push(
        `신강도 ${destiny.score}점으로 신약한 사주입니다. 겸손하고 순응적이며, 타인의 도움 속에서 성장합니다. 용신인 ${destiny.용신}의 기운을 보충하면 큰 발전을 이룰 수 있습니다. 과도한 경쟁이나 독단적 행동은 피하는 것이 좋습니다.`,
      );
    }

    parts.push(
      `용신(用神)은 ${destiny.용신}이며, 이 오행의 기운을 강화하면 운세가 상승합니다. 반대로 기신(忌神)인 ${destiny.기신}의 기운이 강해지면 어려움이 생길 수 있으니 주의하세요.`,
    );

    return parts.join(' ');
  }

  private generateLifePath(
    saju: Saju,
    majorCycles: MajorCycle[],
    _일간Data: DayMasterData,
  ): string {
    const parts: string[] = [];

    // 초년운 (년주 기반)
    const 년오행 = saju.yearPillar.오행.split('/')[0];
    const 초년: Record<string, string> = {
      목: '어린 시절 활기차고 자유로운 환경에서 자랐으며, 성장과 배움의 기회가 많았습니다. 부모의 교육열이 높아 다양한 경험을 할 수 있었습니다.',
      화: '밝고 따뜻한 가정에서 자랐으며, 사랑을 많이 받고 자랐습니다. 어린 시절부터 사교적이고 활발한 성격이 두드러졌습니다.',
      토: '안정적이고 든든한 가정 환경에서 성장했습니다. 물질적으로 풍족하지는 않더라도 정서적으로 안정된 유년기를 보냈습니다.',
      금: '규율이 있는 환경에서 자랐으며, 일찍부터 독립심과 자립심을 키웠습니다. 학업 성취에 대한 기대가 높은 가정이었을 수 있습니다.',
      수: '지적 자극이 풍부한 환경에서 자랐으며, 호기심이 많고 탐구적인 어린 시절을 보냈습니다. 학문적 재능이 일찍 드러났을 수 있습니다.',
    };

    // 중년운 (일주 기반)
    const 일오행 = saju.dayPillar.오행.split('/')[0];
    const 중년: Record<string, string> = {
      목: '중년기에는 끊임없는 성장과 도전의 시기를 맞이합니다. 새로운 사업이나 프로젝트를 시작하기에 좋으며, 창의적인 분야에서 두각을 나타낼 수 있습니다.',
      화: '중년기에는 열정적으로 사회활동에 매진하며, 명예와 인기를 얻을 수 있습니다. 인맥이 넓어지고 사회적 영향력이 커지는 시기입니다.',
      토: '중년기에는 안정적인 기반을 다지며, 가정과 직장에서 든든한 존재가 됩니다. 부동산이나 재산 축적에 유리한 시기입니다.',
      금: '중년기에는 전문성을 인정받고, 사회적 지위가 높아집니다. 결단력 있는 판단으로 중요한 성과를 이루며, 권위 있는 위치에 오를 수 있습니다.',
      수: '중년기에는 지혜와 통찰력이 깊어지며, 학문이나 연구 분야에서 큰 성과를 거둡니다. 유연한 대처 능력으로 어려운 상황도 잘 극복합니다.',
    };

    // 말년운 (시주 기반)
    const 시오행 = saju.timePillar.오행.split('/')[0];
    const 말년: Record<string, string> = {
      목: '말년에는 여전히 활력이 넘치며, 새로운 취미나 활동을 즐기게 됩니다. 자녀들이 성장하여 부모를 기쁘게 하며, 건강한 노년을 보낼 수 있습니다.',
      화: '말년에는 따뜻한 가정과 사회적 존경 속에서 행복한 시간을 보냅니다. 자녀들이 밝고 성공적이며, 주변에 사람이 끊이지 않는 풍요로운 노후입니다.',
      토: '안정적이고 평화로운 노년을 보내며, 자녀들의 효도를 받습니다. 부동산이나 재산이 노후 생활을 든든하게 뒷받침해줍니다.',
      금: '품위 있고 격조 높은 노년을 보내며, 자녀들이 사회적으로 성공합니다. 건강 관리에 꾸준히 신경 쓰면 장수할 수 있습니다.',
      수: '지혜로운 노인으로 존경받으며, 후학 양성이나 멘토 역할을 하게 됩니다. 자녀들이 총명하고, 정신적으로 풍요로운 노후를 보냅니다.',
    };

    parts.push(
      `【초년운(0~15세)】 ${초년[년오행] || '다양한 경험을 하며 성장했습니다.'}`,
    );
    parts.push(
      `【중년운(30~50세)】 ${중년[일오행] || '안정적인 중년기를 보냅니다.'}`,
    );
    parts.push(
      `【말년운(50세~)】 ${말년[시오행] || '평안한 노후를 보냅니다.'}`,
    );

    // 대운 흐름 요약
    if (majorCycles.length > 0) {
      const 전반 = majorCycles.slice(0, 4);
      const 후반 = majorCycles.slice(4);
      const 전반길 = 전반.filter(
        (c) => c.rating === '대길' || c.rating === '길',
      ).length;
      const 후반길 = 후반.filter(
        (c) => c.rating === '대길' || c.rating === '길',
      ).length;

      if (전반길 > 후반길) {
        parts.push(
          '【대운 흐름】 인생 전반부에 운이 강하게 작용합니다. 젊은 시절에 기회를 잘 잡아 기반을 다지는 것이 중요하며, 후반부에는 안정과 내실을 추구하는 것이 좋습니다.',
        );
      } else if (후반길 > 전반길) {
        parts.push(
          '【대운 흐름】 인생 후반부에 운이 더 강하게 작용합니다. 젊은 시절에는 실력을 쌓고 인내하며, 중년 이후에 큰 성과를 거둘 수 있는 대기만성형 인생입니다.',
        );
      } else {
        parts.push(
          '【대운 흐름】 인생 전반에 걸쳐 고르게 운이 분포되어 있습니다. 꾸준한 노력과 성실함이 장기적으로 좋은 결과를 가져다 줄 것입니다.',
        );
      }
    }

    return parts.join(' ');
  }

  private generateWealthFortune(
    saju: Saju,
    destiny: DestinyResult,
    _fiveElements: FiveElementsAnalysis,
  ): string {
    const 일간 = saju.dayPillar.천간;
    const 일간Index = this.천간.indexOf(일간);
    const 일간오행 = this.천간오행[일간Index];
    const 일행 = this.오행목록.indexOf(일간오행);
    const 재성오행 = this.오행목록[(일행 + 2) % 5];

    const parts: string[] = [];

    // 사주 내 재성 분석
    const pillars = [
      saju.yearPillar,
      saju.monthPillar,
      saju.dayPillar,
      saju.timePillar,
    ];
    let 재성count = 0;
    pillars.forEach((p) => {
      const [천, 지] = p.오행.split('/');
      if (천 === 재성오행) 재성count++;
      if (지 === 재성오행) 재성count++;
    });

    if (재성count >= 3) {
      parts.push(
        `사주에 재성(${재성오행})이 매우 풍부하여 재물복이 강합니다. 돈을 벌 기회가 많이 찾아오며, 재테크에도 소질이 있습니다. 다만, 재물이 많으면 관재나 시비에 휘말릴 수 있으니 관리를 잘해야 합니다.`,
      );
    } else if (재성count >= 1) {
      parts.push(
        `사주에 재성이 적당히 있어 꾸준한 재물운을 타고났습니다. 큰 횡재보다는 성실한 노력을 통해 안정적으로 재산을 모으는 유형입니다. 저축과 장기 투자가 유리합니다.`,
      );
    } else {
      parts.push(
        `사주에 재성이 부족하여 재물을 모으는 데 다소 어려움이 있을 수 있습니다. 투기나 위험한 투자보다는 전문 기술이나 지식을 통한 안정적 수입을 추구하는 것이 좋습니다.`,
      );
    }

    if (destiny.score >= 50) {
      parts.push(
        '신강한 사주이므로 적극적인 재테크와 사업 활동이 가능합니다. 자신의 능력으로 재물을 만들어내는 힘이 있습니다.',
      );
    } else {
      parts.push(
        '신약한 사주이므로 무리한 투자나 사업 확장보다는 안정적인 수입원을 확보하는 것이 우선입니다. 귀인의 도움이나 협력 관계를 통해 재물을 얻는 것이 유리합니다.',
      );
    }

    return parts.join(' ');
  }

  private generateLoveFortune(
    saju: Saju,
    destiny: DestinyResult,
    gender: string,
  ): string {
    const 일간 = saju.dayPillar.천간;
    const 일간Index = this.천간.indexOf(일간);
    const 일간오행 = this.천간오행[일간Index];
    const 일행 = this.오행목록.indexOf(일간오행);
    const parts: string[] = [];

    // 남성: 재성 = 배우자, 여성: 관성 = 배우자
    const 배우자오행 =
      gender === '남성'
        ? this.오행목록[(일행 + 2) % 5] // 재성
        : this.오행목록[(일행 + 3) % 5]; // 관성
    const 배우자관계 = gender === '남성' ? '재성' : '관성';

    const pillars = [
      saju.yearPillar,
      saju.monthPillar,
      saju.dayPillar,
      saju.timePillar,
    ];
    let 배우자count = 0;
    pillars.forEach((p) => {
      const [천, 지] = p.오행.split('/');
      if (천 === 배우자오행) 배우자count++;
      if (지 === 배우자오행) 배우자count++;
    });

    // 일지(배우자궁) 분석
    const 일지오행 = saju.dayPillar.오행.split('/')[1];
    const _일지십성분석 = this.get오행관계(일간오행, 일지오행);

    if (배우자count >= 3) {
      parts.push(
        `사주에 ${배우자관계}(${배우자오행})이 풍부하여 이성 인연이 많습니다. 연애 기회가 자주 찾아오며, 매력적인 이성에게 인기가 많습니다. 다만, 인연이 많은 만큼 바람기에 주의해야 하며, 한 사람에게 집중하는 것이 행복한 결혼 생활의 열쇠입니다.`,
      );
    } else if (배우자count >= 1) {
      parts.push(
        `사주에 ${배우자관계}이 적당히 있어 안정적인 연애와 결혼이 기대됩니다. 진지하고 깊은 관계를 추구하며, 한 번 인연을 맺으면 오래 유지하는 성향입니다.`,
      );
    } else {
      parts.push(
        `사주에 ${배우자관계}이 부족하여 연애에 소극적이거나 만남의 기회가 적을 수 있습니다. 적극적으로 사교 활동에 참여하고, 자신의 매력을 표현하는 연습이 필요합니다.`,
      );
    }

    // 배우자궁(일지) 해석
    const 배우자궁해석: Record<string, string> = {
      목: '배우자는 성장 지향적이고 진취적인 사람일 가능성이 높습니다. 함께 발전하고 성장하는 관계를 형성합니다.',
      화: '배우자는 밝고 열정적인 사람이며, 따뜻하고 활기찬 가정을 꾸리게 됩니다. 서로의 감정 표현이 풍부한 관계입니다.',
      토: '배우자는 듬직하고 안정적인 사람입니다. 신뢰를 바탕으로 한 단단한 가정을 이루며, 경제적으로도 안정됩니다.',
      금: '배우자는 원칙적이고 세련된 사람입니다. 서로의 독립성을 존중하면서도 품격 있는 가정을 꾸립니다.',
      수: '배우자는 지적이고 깊이 있는 사람입니다. 정신적 교감이 깊은 부부 관계를 형성하며, 서로의 내면 세계를 이해합니다.',
    };
    parts.push(배우자궁해석[일지오행] || '');

    return parts.join(' ');
  }

  private get오행관계(a: string, b: string): string {
    const 행a = this.오행목록.indexOf(a);
    const 행b = this.오행목록.indexOf(b);
    if (행a === 행b) return '비겁';
    if ((행a + 1) % 5 === 행b) return '식상';
    if ((행a + 2) % 5 === 행b) return '재성';
    if ((행a + 3) % 5 === 행b) return '관성';
    if ((행a + 4) % 5 === 행b) return '인성';
    return '';
  }

  private generateCareerPathFortune(
    saju: Saju,
    destiny: DestinyResult,
    일간Data: DayMasterData,
  ): string {
    const parts: string[] = [];
    const 일간오행 = 일간Data.element;

    // 일간 오행별 직업 적성
    const 적성: Record<string, string> = {
      목: '교육자, 의사, 작가, 디자이너, 건축가, 환경 전문가 등 창의성과 성장을 추구하는 분야에 적합합니다. 사람을 가르치거나 새로운 것을 만들어내는 일에서 보람을 느낍니다.',
      화: '방송인, 연예인, 마케터, 외교관, 요리사, 에너지 분야 등 밝고 활동적인 분야에서 빛을 발합니다. 사람들 앞에 서거나 표현하는 직업이 천직입니다.',
      토: '부동산 전문가, 농업인, 컨설턴트, 중개인, 공무원 등 신뢰와 안정이 핵심인 분야에서 성공합니다. 사람과 사람을 연결하거나 기반을 다지는 일에 탁월합니다.',
      금: '금융인, 법률가, 엔지니어, IT 전문가, 외과의 등 정밀함과 전문성이 요구되는 분야에 적합합니다. 분석력과 결단력이 빛을 발하는 직업이 좋습니다.',
      수: '학자, 연구원, 무역상, 관광업자, 물류 전문가 등 지식과 유연성이 필요한 분야에서 능력을 발휘합니다. 끊임없이 배우고 변화에 적응하는 직업이 적합합니다.',
    };

    parts.push(적성[일간오행] || '');

    if (destiny.score >= 55) {
      parts.push(
        '신강한 사주이므로 독립 사업이나 리더 역할이 잘 맞습니다. 자신이 주도하는 사업이나 프로젝트에서 큰 성과를 거둘 수 있습니다. 창업, 프리랜서, CEO 등 자율성이 높은 직업이 적합합니다.',
      );
    } else if (destiny.score >= 45) {
      parts.push(
        '적당한 균형의 사주이므로 조직 내에서도 독립적으로도 모두 잘할 수 있습니다. 대기업이나 전문직에서 안정적으로 성장하면서 기회가 오면 독립하는 것도 좋은 전략입니다.',
      );
    } else {
      parts.push(
        '신약한 사주이므로 팀워크나 조직 내에서의 역할이 더 적합합니다. 좋은 상사나 멘토를 만나면 크게 성장할 수 있으며, 전문 기술을 갈고닦아 인정받는 방향이 좋습니다. 동업이나 파트너십을 통한 사업도 유리합니다.',
      );
    }

    // 월주(사회궁) 기반 직업 환경
    const 월천간오행 = saju.monthPillar.오행.split('/')[0];
    const 직업환경: Record<string, string> = {
      목: '성장하는 기업이나 교육 기관에서 일하면 좋은 성과를 거둘 수 있습니다.',
      화: '활기차고 역동적인 직장 환경이 가장 잘 맞습니다.',
      토: '안정적이고 체계적인 조직에서 능력을 인정받습니다.',
      금: '전문성을 중시하는 조직이나 기술 기업에서 두각을 나타냅니다.',
      수: '유연하고 창의적인 직장 문화에서 최고의 성과를 냅니다.',
    };
    parts.push(직업환경[월천간오행] || '');

    return parts.join(' ');
  }

  private generateFamilyFortune(
    saju: Saju,
    _fiveElements: FiveElementsAnalysis,
  ): string {
    const parts: string[] = [];

    // 년주(조상/부모궁) 분석
    const 년오행 = saju.yearPillar.오행.split('/');
    parts.push(
      `【부모운】 년주 ${saju.yearPillar.천간한자}${saju.yearPillar.지지한자}의 기운으로 보아, `,
    );
    const 부모: Record<string, string> = {
      목: '부모님으로부터 성장과 교육의 혜택을 받았습니다. 학업에 대한 지원이 있었으며, 부모의 기대가 높은 가정입니다.',
      화: '따뜻하고 애정이 넘치는 가정에서 자랐습니다. 부모님의 사랑을 많이 받았으며, 밝은 가정 분위기 속에서 성장했습니다.',
      토: '안정적이고 든든한 가정 배경이 있습니다. 부모님이 성실하고 책임감이 강하며, 물질적 기반이 탄탄한 편입니다.',
      금: '엄격하지만 원칙적인 가정에서 자랐습니다. 교육과 예절을 중시하는 가풍이 있으며, 자립심을 일찍 키웠습니다.',
      수: '지적이고 학문적인 가풍이 있습니다. 부모님이 현명하고 교양이 있으며, 자녀의 지적 성장을 중시했습니다.',
    };
    parts[parts.length - 1] +=
      부모[년오행[0]] || '다양한 경험을 제공하는 가정입니다.';

    // 시주(자녀궁) 분석
    const 시오행 = saju.timePillar.오행.split('/');
    const 자녀: Record<string, string> = {
      목: '자녀가 총명하고 진취적이며, 자라면서 큰 발전을 이룹니다. 교육 분야에서 좋은 성과를 거두며, 독립적이고 창의적인 아이로 성장합니다.',
      화: '자녀가 밝고 활발하며, 사교적인 성격입니다. 예체능 분야에서 재능을 보일 수 있으며, 부모에게 기쁨을 주는 아이입니다.',
      토: '자녀가 착하고 안정적이며, 부모에게 효도하는 성품입니다. 성실하고 꾸준한 노력으로 사회에서 인정받는 사람으로 성장합니다.',
      금: '자녀가 똑똑하고 결단력이 있으며, 전문 분야에서 성공할 가능성이 높습니다. 완벽주의 성향이 있어 학업 성취도가 높습니다.',
      수: '자녀가 지혜롭고 직관력이 뛰어납니다. 학문이나 예술 분야에서 재능을 보이며, 깊이 있는 사고력을 가진 아이로 성장합니다.',
    };
    parts.push(
      `【자녀운】 시주 ${saju.timePillar.천간한자}${saju.timePillar.지지한자}의 기운으로 보아, ${자녀[시오행[0]] || '자녀가 건강하게 잘 성장합니다.'}`,
    );

    // 가정 전체 화합도
    const 오행종류 = new Set<string>();
    [
      saju.yearPillar,
      saju.monthPillar,
      saju.dayPillar,
      saju.timePillar,
    ].forEach((p) => {
      const [천, 지] = p.오행.split('/');
      오행종류.add(천);
      오행종류.add(지);
    });

    if (오행종류.size >= 4) {
      parts.push(
        '【가정 화합】 사주의 오행이 다양하게 분포되어 있어, 가족 간의 역할 분담이 잘 이루어지고 서로 보완적인 관계를 형성합니다. 다양성 속에서 조화를 이루는 행복한 가정입니다.',
      );
    } else if (오행종류.size >= 3) {
      parts.push(
        '【가정 화합】 사주의 오행이 적당히 분포되어 가정의 기본적인 균형이 유지됩니다. 부족한 오행을 가족 구성원이 보완해줄 때 더욱 화목한 가정이 됩니다.',
      );
    } else {
      parts.push(
        '【가정 화합】 사주의 오행이 한쪽에 치우쳐 있어, 가족 관계에서 비슷한 성향으로 인한 충돌이 있을 수 있습니다. 서로 다른 면을 존중하고 이해하는 노력이 필요합니다.',
      );
    }

    return parts.join(' ');
  }

  // ===== 기존 해석 메서드 =====

  private generateInterpretation(saju: Saju): SajuInterpretation {
    const interpretation = new SajuInterpretation();

    const dayMasterKey = saju.dayPillar.천간;
    const dayMasterData = this.일간풀이[dayMasterKey];
    interpretation.dayMaster = {
      element: dayMasterData.element,
      name: dayMasterData.name,
      hanja: dayMasterData.hanja,
      personality: dayMasterData.personality,
      strengths: dayMasterData.strengths,
      weaknesses: dayMasterData.weaknesses,
    } as DayMasterInfo;

    interpretation.fiveElements = this.analyzeFiveElements(saju);
    interpretation.overall = this.generateOverall(saju, interpretation);
    interpretation.career = this.generateCareer(
      interpretation.dayMaster.element,
      interpretation.fiveElements,
    );
    interpretation.relationship = this.generateRelationship(
      dayMasterKey,
      interpretation.fiveElements,
    );
    interpretation.health = this.generateHealth(interpretation.fiveElements);
    interpretation.advice = this.generateAdvice(
      interpretation.fiveElements,
      dayMasterKey,
    );

    // 대운
    interpretation.majorCycles = this.calculateMajorCycles(saju);

    // 총운
    interpretation.totalFortune = this.generateTotalFortune(
      saju,
      interpretation.fiveElements,
      interpretation.majorCycles,
    );

    return interpretation;
  }

  private analyzeFiveElements(saju: Saju): FiveElementsAnalysis {
    const counts: Record<string, number> = {
      목: 0,
      화: 0,
      토: 0,
      금: 0,
      수: 0,
    };
    const pillars = [
      saju.yearPillar,
      saju.monthPillar,
      saju.dayPillar,
      saju.timePillar,
    ];

    pillars.forEach((pillar) => {
      const [천간오행, 지지오행] = pillar.오행.split('/');
      counts[천간오행]++;
      counts[지지오행]++;
    });

    const elements = ['목', '화', '토', '금', '수'];
    const max = Math.max(...Object.values(counts));
    const min = Math.min(...Object.values(counts));

    const dominant = elements.filter((e) => counts[e] === max).join(', ');
    const lacking = elements
      .filter((e) => counts[e] === min && counts[e] <= 1)
      .join(', ');

    let balance = '';
    const variance = max - min;
    if (variance <= 1) {
      balance =
        '오행이 비교적 균형잡혀 있습니다. 안정적인 기운을 타고났습니다.';
    } else if (variance <= 2) {
      balance = `${dominant}의 기운이 강하며, 이 기운을 잘 활용하면 좋습니다.`;
    } else {
      balance = `${dominant}의 기운이 매우 강합니다. ${lacking || '부족한 오행'}의 기운을 보완하면 좋겠습니다.`;
    }

    return {
      wood: counts['목'],
      fire: counts['화'],
      earth: counts['토'],
      metal: counts['금'],
      water: counts['수'],
      dominant: this.translateElement(dominant),
      lacking: lacking ? this.translateElement(lacking) : '없음',
      balance,
    } as FiveElementsAnalysis;
  }

  private translateElement(korean: string): string {
    const map: Record<string, string> = {
      목: '목(木)',
      화: '화(火)',
      토: '토(土)',
      금: '금(金)',
      수: '수(水)',
    };
    return korean
      .split(', ')
      .map((e) => map[e] || e)
      .join(', ');
  }

  private generateOverall(
    saju: Saju,
    interpretation: SajuInterpretation,
  ): string[] {
    const overall: string[] = [];
    const dayMaster = interpretation.dayMaster;
    const elements = interpretation.fiveElements;

    overall.push(
      `${saju.name}님은 ${dayMaster.hanja}(${dayMaster.name}) 일간으로, ${dayMaster.element}의 기운을 타고났습니다.`,
    );
    overall.push(dayMaster.personality[0]);
    if (elements.dominant !== '없음') {
      overall.push(`사주에서 ${elements.dominant}의 기운이 강하게 나타납니다.`);
    }
    overall.push(
      `년주 ${saju.yearPillar.천간한자}${saju.yearPillar.지지한자}는 조상과 어린 시절의 운을 나타내며, ${this.getYearPillarMeaning(saju.yearPillar)}`,
    );
    overall.push(
      `월주 ${saju.monthPillar.천간한자}${saju.monthPillar.지지한자}는 부모와 청년기의 운을 나타내며, ${this.getMonthPillarMeaning(saju.monthPillar)}`,
    );
    overall.push(
      `일주 ${saju.dayPillar.천간한자}${saju.dayPillar.지지한자}는 본인과 배우자의 운을 나타내며, ${this.getDayPillarMeaning(saju.dayPillar)}`,
    );
    overall.push(
      `시주 ${saju.timePillar.천간한자}${saju.timePillar.지지한자}는 자녀와 말년의 운을 나타내며, ${this.getTimePillarMeaning(saju.timePillar)}`,
    );

    return overall;
  }

  private getYearPillarMeaning(pillar: Pillar): string {
    const meanings: Record<string, string> = {
      목: '활기차고 발전적인 어린 시절을 보냈거나 보낼 가능성이 있습니다.',
      화: '밝고 활발한 가정 환경에서 자랐을 가능성이 높습니다.',
      토: '안정적이고 든든한 가정의 기반이 있습니다.',
      금: '규율 있고 엄격한 환경에서 성장했을 수 있습니다.',
      수: '지혜롭고 학문적인 가풍이 있는 집안입니다.',
    };
    const element = pillar.오행.split('/')[0];
    return meanings[element] || '다양한 경험을 하며 성장했습니다.';
  }

  private getMonthPillarMeaning(pillar: Pillar): string {
    const meanings: Record<string, string> = {
      목: '성장기에 많은 발전과 기회가 있습니다.',
      화: '청년기에 열정적으로 활동하며 성과를 낼 수 있습니다.',
      토: '사회생활에서 신뢰를 얻고 안정을 추구합니다.',
      금: '청년기에 결단력 있게 자신의 길을 개척합니다.',
      수: '학업과 지식 축적에 좋은 시기를 보냅니다.',
    };
    const element = pillar.오행.split('/')[0];
    return meanings[element] || '다양한 경험을 통해 성장합니다.';
  }

  private getDayPillarMeaning(pillar: Pillar): string {
    const meanings: Record<string, string> = {
      목: '배우자와 함께 성장하고 발전하는 관계를 형성합니다.',
      화: '열정적이고 따뜻한 가정을 꾸릴 수 있습니다.',
      토: '안정적이고 믿음직한 가정생활이 예상됩니다.',
      금: '원칙적이고 체계적인 가정을 운영합니다.',
      수: '지적이고 깊이 있는 부부관계를 형성합니다.',
    };
    const element = pillar.오행.split('/')[0];
    return meanings[element] || '조화로운 가정생활을 영위합니다.';
  }

  private getTimePillarMeaning(pillar: Pillar): string {
    const meanings: Record<string, string> = {
      목: '말년에도 활기차고 발전적인 삶을 살게 됩니다.',
      화: '자녀들이 밝고 활발하며, 노후가 따뜻합니다.',
      토: '안정적인 노후와 효도하는 자녀를 기대할 수 있습니다.',
      금: '자녀가 성공적이며, 품위 있는 노년을 보냅니다.',
      수: '지혜로운 노년을 보내며, 자녀들이 총명합니다.',
    };
    const element = pillar.오행.split('/')[0];
    return meanings[element] || '편안한 노후를 보낼 수 있습니다.';
  }

  private generateCareer(
    element: string,
    fiveElements: FiveElementsAnalysis,
  ): string {
    const careers: Record<string, string> = {
      목: '교육, 의료, 출판, 패션, 인테리어, 농업, 환경 관련 분야에서 능력을 발휘할 수 있습니다. 창의적이고 성장하는 분야가 적합합니다.',
      화: '방송, 연예, 광고, 마케팅, 요식업, 에너지 산업 등 밝고 활동적인 분야에서 두각을 나타낼 수 있습니다.',
      토: '부동산, 건설, 농업, 중개업, 컨설팅 등 신뢰와 안정이 필요한 분야에서 성공할 가능성이 높습니다.',
      금: '금융, 법률, 기계, IT, 귀금속, 정밀 산업 등 정확성과 전문성이 요구되는 분야에 적합합니다.',
      수: '무역, 물류, 유통, 관광, 음료, 학문 연구 등 유연성과 지식이 필요한 분야에서 능력을 발휘합니다.',
    };

    let career = careers[element] || '';

    if (fiveElements.dominant.includes('목')) {
      career += ' 특히 성장과 발전이 있는 분야에서 운이 좋습니다.';
    } else if (fiveElements.dominant.includes('금')) {
      career += ' 전문 기술직이나 관리직에서 능력을 인정받을 수 있습니다.';
    }

    return career;
  }

  private generateRelationship(
    dayMaster: string,
    _fiveElements: FiveElementsAnalysis,
  ): string {
    const relationships: Record<string, string> = {
      갑: '리더십이 있어 사람들이 따르지만, 때로는 고집으로 인해 갈등이 생길 수 있습니다. 상대방의 의견도 경청하는 자세가 필요합니다.',
      을: '부드럽고 친화력이 좋아 대인관계가 원만합니다. 다만 자신의 의견을 명확히 표현하는 연습이 필요합니다.',
      병: '밝고 사교적이어서 인기가 많습니다. 다만 지나친 열정이 부담을 줄 수 있으니 적절한 거리감을 유지하세요.',
      정: '섬세하고 배려심이 깊어 깊은 관계를 형성합니다. 예민한 면이 있으니 상처받지 않도록 주의하세요.',
      무: '듬직하고 신뢰감을 주어 많은 사람들이 의지합니다. 때로는 자신의 감정도 표현해보세요.',
      기: '겸손하고 헌신적이어서 좋은 관계를 유지합니다. 자신의 가치도 인정받을 수 있도록 하세요.',
      경: '솔직하고 정의로워 신뢰를 받습니다. 다만 직설적인 화법이 상처가 될 수 있으니 배려하세요.',
      신: '품위 있고 세련되어 좋은 인상을 줍니다. 다만 까다로운 면이 관계에 어려움을 줄 수 있습니다.',
      임: '포용력이 크고 대범하여 많은 친구를 사귑니다. 일관성 있는 모습을 보여주면 더 좋습니다.',
      계: '깊이 있고 진실된 관계를 추구합니다. 마음을 좀 더 열면 더 풍성한 인간관계를 맺을 수 있습니다.',
    };

    return relationships[dayMaster] || '원만한 대인관계를 유지할 수 있습니다.';
  }

  private generateHealth(fiveElements: FiveElementsAnalysis): string {
    const healthIssues: string[] = [];

    if (fiveElements.wood <= 1) {
      healthIssues.push(
        '간, 담, 눈 건강에 신경 쓰세요. 푸른 채소를 많이 섭취하고 스트레스 관리가 중요합니다.',
      );
    }
    if (fiveElements.fire <= 1) {
      healthIssues.push(
        '심장, 소장, 혈액순환에 주의하세요. 규칙적인 운동과 충분한 휴식이 필요합니다.',
      );
    }
    if (fiveElements.earth <= 1) {
      healthIssues.push(
        '위장, 비장 건강을 챙기세요. 규칙적인 식사와 소화에 좋은 음식을 권합니다.',
      );
    }
    if (fiveElements.metal <= 1) {
      healthIssues.push(
        '폐, 대장, 피부 건강에 유의하세요. 호흡기 관리와 피부 보습에 신경 쓰세요.',
      );
    }
    if (fiveElements.water <= 1) {
      healthIssues.push(
        '신장, 방광, 귀 건강에 주의하세요. 충분한 수분 섭취와 휴식이 필요합니다.',
      );
    }

    if (healthIssues.length === 0) {
      return '전반적으로 건강운이 양호합니다. 균형 잡힌 생활습관을 유지하면 건강을 잘 지킬 수 있습니다.';
    }

    return healthIssues.join(' ');
  }

  private generateAdvice(
    fiveElements: FiveElementsAnalysis,
    dayMaster: string,
  ): string {
    const advices: string[] = [];

    if (fiveElements.lacking !== '없음') {
      const supplement: Record<string, string> = {
        '목(木)': '봄철 활동, 동쪽 방향, 푸른색 활용을 권합니다.',
        '화(火)': '여름철 활동, 남쪽 방향, 붉은색 활용을 권합니다.',
        '토(土)': '환절기 휴식, 중앙, 황색/갈색 활용을 권합니다.',
        '금(金)': '가을철 활동, 서쪽 방향, 흰색/금색 활용을 권합니다.',
        '수(水)': '겨울철 활동, 북쪽 방향, 검은색/파란색 활용을 권합니다.',
      };
      advices.push(
        `부족한 ${fiveElements.lacking}을 보완하기 위해 ${supplement[fiveElements.lacking] || '해당 오행을 보충하세요.'}`,
      );
    }

    const dayMasterAdvice: Record<string, string> = {
      갑: '유연함을 기르고, 때로는 물러설 줄 아는 지혜가 필요합니다.',
      을: '자신감을 갖고 당당하게 의사표현을 하세요.',
      병: '차분함을 유지하고, 깊이 생각한 후 행동하세요.',
      정: '자신의 빛을 숨기지 말고 적극적으로 표현하세요.',
      무: '변화를 두려워하지 말고 새로운 것에 도전하세요.',
      기: '자신의 가치를 인정하고 당당해지세요.',
      경: '부드러움을 더하면 더 좋은 결과를 얻을 수 있습니다.',
      신: '완벽주의를 조금 내려놓으면 마음이 편해집니다.',
      임: '한 가지에 집중하면 더 큰 성과를 이룰 수 있습니다.',
      계: '용기를 내어 새로운 세계로 나아가세요.',
    };

    advices.push(
      dayMasterAdvice[dayMaster] || '자신의 장점을 살리고 단점을 보완하세요.',
    );

    return advices.join(' ');
  }

  // ===== 신년운세 =====
  calculateYearlyFortune(saju: Saju, year: number): YearlyFortune {
    const fortune = new YearlyFortune();
    fortune.year = year;
    fortune.yearPillar = this.calculateYearPillar(year);

    const dayMaster = saju.dayPillar.천간;
    const dayElement = this.일간풀이[dayMaster]?.element || '목';
    const yearElement = this.getElement(fortune.yearPillar.천간);
    const yearJiji = fortune.yearPillar.지지;

    const relation = this.getElementRelation(dayElement, yearElement);

    const dayMasterName = this.일간풀이[dayMaster]?.name || '갑목';
    const yearGan = fortune.yearPillar.천간한자 || '';
    const yearJi = fortune.yearPillar.지지한자 || '';

    // 총운
    const summaryMap: Record<string, string> = {
      비겁: year + '년 ' + yearGan + yearJi + '년은 자신감과 독립심이 강해지는 해입니다. ' + dayMasterName + '의 기운을 가진 당신에게 올해는 자기 자신과 마주하는 시간이 많아집니다. 동료나 경쟁자와의 관계에서 성장할 수 있으며, 자기 주도적인 활동이 빛을 발합니다. 상반기에는 내면의 에너지를 충전하고, 하반기에는 축적된 역량을 바탕으로 본격적인 도약이 시작됩니다. 특히 봄과 가을에 중요한 전환점이 찾아올 수 있으니 준비를 철저히 하세요.',
      식상: year + '년 ' + yearGan + yearJi + '년은 창의력과 표현력이 폭발하는 해입니다. ' + dayMasterName + '의 기운이 식상의 에너지를 만나 예술적 감각과 언어 능력이 극대화됩니다. 새로운 아이디어를 실현하기에 최적의 시기이며, 블로그, SNS, 유튜브 등 자기표현의 채널을 통해 많은 사람들에게 영감을 줄 수 있습니다. 상반기에 시작한 프로젝트가 하반기에 큰 결실을 맺을 가능성이 높으며, 대인관계에서도 매력이 빛나는 한 해가 될 것입니다.',
      재성: year + '년 ' + yearGan + yearJi + '년은 재물운이 활발하게 움직이는 해입니다. ' + dayMasterName + '의 기운이 재성과 만나 경제적 감각이 살아나고, 새로운 수입원이 열리는 시기입니다. 투자와 사업에서 성과를 기대할 수 있으며, 부동산이나 주식 등 재테크에도 관심을 가져볼 만합니다. 다만 상반기에는 공격적인 투자보다 정보 수집에 집중하고, 하반기 특히 8~10월에 구체적인 행동을 취하면 좋은 결과를 얻을 수 있습니다. 과욕은 금물이며, 분수에 맞는 소비 습관이 중요합니다.',
      관성: year + '년 ' + yearGan + yearJi + '년은 사회적 지위와 책임감이 강조되는 해입니다. ' + dayMasterName + '의 기운에 관성의 에너지가 더해져, 직장이나 조직에서 중요한 역할을 맡게 될 가능성이 높습니다. 승진, 이직, 새로운 직책 부여 등 커리어에 의미 있는 변화가 예상됩니다. 리더십을 발휘할 기회가 오지만, 그만큼 부담과 압박도 따릅니다. 상반기에는 기반을 다지고, 하반기에는 적극적으로 기회를 잡으세요. 주변 사람들과의 신뢰 관계가 성공의 핵심 열쇠가 됩니다.',
      인성: year + '년 ' + yearGan + yearJi + '년은 학문과 지혜가 빛나는 해입니다. ' + dayMasterName + '의 기운이 인성의 에너지를 만나 내면의 성장이 두드러집니다. 자격증 취득, 대학원 진학, 새로운 분야 공부 등 배움의 기회가 풍부하며, 어른이나 멘토의 도움을 받을 수 있는 시기입니다. 정신적으로 한 단계 성숙해지는 해이기도 합니다. 상반기에 시작한 학습이 하반기에 구체적인 성과로 나타나며, 특히 자기계발에 투자한 시간은 향후 몇 년간 큰 자산이 될 것입니다.',
    };

    fortune.summary = summaryMap[relation] || year + '년은 변화와 성장의 해입니다.';

    // 전체운
    const overallMap: Record<string, string> = {
      비겁: '올해는 자신의 능력을 시험받는 해입니다. 경쟁 속에서 실력을 키우고, 독자적인 길을 개척하는 것이 핵심입니다. 1~3월에는 새로운 계획을 세우기에 적합하고, 4~6월에는 실행에 옮기는 시기입니다. 7~9월에는 예상치 못한 경쟁 상대가 나타날 수 있으나, 이를 통해 오히려 성장하게 됩니다. 10~12월에는 한 해의 노력이 결실을 맺기 시작하며, 특히 11월에 좋은 소식이 기대됩니다. 주변인과의 비교보다는 어제의 나와 비교하며 성장하는 자세가 중요합니다.',
      식상: '올해는 감성과 재능이 빛나는 해입니다. 표현하고 싶은 것을 적극적으로 드러내세요. 1~3월에는 영감이 넘치는 시기로 새로운 프로젝트를 구상하기 좋습니다. 4~6월에는 사람들과의 교류가 활발해지며 협업의 기회가 생깁니다. 7~9월에는 창작 활동에서 큰 성과를 낼 수 있고, 10~12월에는 그 결과물이 인정받는 시기입니다. 새로운 인연도 기대할 수 있으며, 특히 5월과 9월에 의미 있는 만남이 예상됩니다. 자신의 감정에 솔직해지는 것이 행운의 열쇠입니다.',
      재성: '올해는 재물에 대한 감각이 살아나는 해입니다. 적극적인 경제활동이 좋은 결과를 가져옵니다. 1~3월에는 재정 계획을 꼼꼼히 세우고, 4~6월에는 새로운 수입원을 탐색하세요. 7~8월에는 예상치 못한 지출이 발생할 수 있으니 비상금을 준비해두는 것이 좋습니다. 9~10월이 올해 재물운의 정점으로, 이 시기에 중요한 재무 결정을 내리면 유리합니다. 11~12월에는 한 해의 수확을 정리하며 내년을 준비하세요. 과도한 소비와 충동적인 투자는 반드시 피하고, 꾸준한 저축 습관이 큰 힘이 됩니다.',
      관성: '올해는 조직 내에서의 역할이 중요해지는 해입니다. 1~3월에는 새로운 업무나 프로젝트를 맡게 될 수 있으며, 이를 성실히 수행하면 상반기 내 좋은 평가를 받게 됩니다. 4~6월에는 동료와의 관계에서 리더십을 발휘할 기회가 오고, 7~9월에는 중요한 결정을 내려야 하는 순간이 찾아옵니다. 10~12월에는 한 해의 성과가 공식적으로 인정받는 시기입니다. 원칙을 지키면서 유연하게 대처하면 좋은 성과를 얻을 수 있으며, 특히 상사나 윗사람과의 관계를 잘 관리하는 것이 핵심입니다.',
      인성: '올해는 내면의 성장이 두드러지는 해입니다. 1~3월에는 새로운 분야에 대한 호기심이 강해지며 학습 동기가 높아집니다. 4~6월에는 멘토나 스승을 만날 수 있는 귀한 시기이니 적극적으로 배움의 기회를 찾으세요. 7~9월에는 그동안 축적한 지식을 실무에 적용할 기회가 생기고, 10~12월에는 자격증 시험이나 중요한 학업 목표를 달성할 수 있습니다. 건강 관리에도 각별히 신경 쓰세요. 특히 수면의 질을 높이고, 과로를 피하는 것이 중요합니다. 정신적 여유를 유지하면 운이 따릅니다.',
    };
    fortune.overall = overallMap[relation] || '균형 잡힌 한 해가 될 것입니다.';

    // 재물운
    const wealthMap: Record<string, string> = {
      비겁: '독자적인 사업이나 프리랜서 활동에서 수입이 발생합니다. 공동 투자는 손해를 볼 수 있으니 피하는 것이 좋으며, 자신만의 기술이나 능력으로 벌어들이는 수입이 가장 안정적입니다. 상반기에는 절약하는 습관을 들이고, 하반기에 기회가 왔을 때 과감하게 투자하세요. 보증이나 대출은 최대한 자제하고, 현금 흐름 관리에 집중하는 것이 올해 재물운의 핵심입니다. 연말에 예상치 못한 수입이 들어올 수 있습니다.',
      식상: '창의적인 활동에서 수익이 생깁니다. 부업이나 사이드 프로젝트가 의외의 수입원이 될 수 있으며, 특히 온라인 활동을 통한 수익 창출이 유리합니다. 콘텐츠 제작, 강의, 컨설팅 등 자신의 재능을 활용한 활동이 좋은 결과를 가져옵니다. 다만 수입이 불규칙할 수 있으므로 기본적인 저축은 유지하세요. 6월과 10월에 재물운이 가장 좋으며, 이 시기에 중요한 재무 결정을 내리면 유리합니다.',
      재성: '직접적인 재물 유입이 기대되는 가장 좋은 해입니다. 부동산, 주식, 사업 모두 긍정적인 기운이 감돌며, 특히 3~5월과 9~11월에 재물운이 집중됩니다. 새로운 사업 아이템이나 투자처를 물색하고 있다면 올해가 적기입니다. 다만 한 곳에 모든 자금을 집중하기보다 분산 투자가 안전하며, 단기 수익보다 장기적 안목으로 접근하세요. 주변의 투자 유혹에 현혹되지 말고 자신만의 판단 기준을 세우는 것이 중요합니다.',
      관성: '안정적인 급여 수입이 유지되며, 직장 내 보너스나 승진에 따른 수입 증가가 기대됩니다. 올해는 투기성 재테크보다 저축과 적금 같은 안전한 재테크가 유리합니다. 4~6월에 예상치 못한 지출이 있을 수 있으니 비상금을 준비해두세요. 하반기에는 재정 상황이 안정되며, 특히 10월 이후로 여유가 생깁니다. 부동산과 관련된 결정은 신중하게 내리되, 전문가의 조언을 구하면 좋은 결과를 얻을 수 있습니다.',
      인성: '큰 재물보다는 안정적인 수입에 집중하는 것이 올해의 전략입니다. 자기계발에 투자한 비용은 장기적으로 몇 배의 수익으로 돌아옵니다. 상반기에는 교육비나 학습 관련 지출이 늘어날 수 있지만, 이는 미래를 위한 투자로 보세요. 하반기에는 새로운 자격이나 능력을 통해 수입이 증가할 수 있습니다. 지인을 통한 재테크 정보는 한 번 더 검증하고, 확실한 것에만 투자하는 보수적 전략이 유리합니다.',
    };
    fortune.wealth = wealthMap[relation] || '안정적인 재물운이 예상됩니다.';

    // 연애운
    const loveMap: Record<string, string> = {
      비겁: '독립적인 연애를 추구하게 되는 해입니다. 같은 목표와 가치관을 가진 사람과의 만남이 좋으며, 취미 모임이나 동호회 활동에서 인연을 만날 확률이 높습니다. 기존 커플은 서로의 개인 공간을 존중하는 것이 관계 유지의 핵심입니다. 3~4월에 새로운 만남의 기회가 있고, 8~9월에는 관계의 전환점이 될 수 있는 이벤트가 예상됩니다. 솔로는 자기 매력을 키우는 데 집중하면 자연스럽게 좋은 인연이 찾아옵니다.',
      식상: '매력이 빛나는 해입니다. 언어적 표현력과 감성이 극대화되어 이성에게 강한 호감을 줄 수 있습니다. 새로운 만남의 기회가 많고, 특히 문화 활동(전시, 공연, 독서 모임)에서 인연을 만날 수 있습니다. 솔로에게는 2월, 5월, 9월이 연애 운이 좋은 시기이며, 커플은 함께 새로운 경험을 공유하면 관계가 더 깊어집니다. 감정 표현을 아끼지 말되, 상대의 감정도 세심하게 살피세요.',
      재성: '적극적인 만남이 좋은 결과를 가져오는 해입니다. 소개팅, 미팅, 앱 등 다양한 경로에서 인연을 만날 수 있으며, 상반기보다 하반기에 더 좋은 인연이 기다리고 있습니다. 커플은 경제적인 목표를 함께 설정하면 관계가 안정되고, 동거나 결혼 등 한 단계 나아가는 결정을 내리기 좋은 해입니다. 4월과 10월에 로맨틱한 이벤트가 예상되며, 진심을 담은 선물이 관계를 더욱 돈독하게 만듭니다.',
      관성: '진지한 만남이 이루어질 수 있는 해입니다. 가벼운 연애보다 결혼을 전제로 한 만남이 유리하며, 부모님이나 지인의 소개로 만난 사람과의 궁합이 좋습니다. 솔로는 3~5월에 운명적인 만남이 기대되고, 커플은 프로포즈나 결혼 준비를 시작하기 좋은 시기입니다. 다만 일에 치여 연인에게 소홀해지지 않도록 주의하세요. 주말에는 반드시 둘만의 시간을 만들어 감정적 유대를 유지하는 것이 중요합니다.',
      인성: '정신적으로 깊은 교감을 나눌 수 있는 사람을 만날 수 있는 해입니다. 외모보다 내면의 가치를 중시하는 만남이 오래가며, 독서 모임, 스터디 그룹, 종교 활동 등에서 뜻이 맞는 인연을 만날 수 있습니다. 서두르지 말고 천천히 관계를 발전시키세요. 6~8월에 마음이 통하는 사람이 나타날 수 있으며, 커플은 함께 여행이나 학습 활동을 하면 관계가 한층 성숙해집니다. 상대의 지적 매력에 끌리는 시기입니다.',
    };
    fortune.love = loveMap[relation] || '인연을 소중히 하면 좋은 만남이 있습니다.';

    // 직업운
    const careerMap: Record<string, string> = {
      비겁: '독립적인 프로젝트나 창업에 유리한 해입니다. 조직 내에서는 자신의 전문 분야를 확실히 구축하는 것이 중요합니다. 팀보다는 개인 역량을 키우는 데 집중하되, 필요한 협업은 적극적으로 참여하세요. 이직을 고려하고 있다면 4~6월이 적기이며, 프리랜서 전환이나 부업 시작도 좋은 결과를 가져올 수 있습니다. 경쟁이 치열해지는 시기이지만, 이를 통해 실력이 한 단계 성장합니다. 하반기에 의미 있는 성과를 거둘 수 있습니다.',
      식상: '창의적인 분야에서 두각을 나타내는 해입니다. 기획, 디자인, 콘텐츠, 마케팅 분야에서 좋은 성과가 기대되며, 새로운 아이디어를 제안하면 상사에게 인정받을 수 있습니다. 프레젠테이션이나 발표 능력이 빛나는 시기이니 적극적으로 나서세요. 상반기에 시작한 프로젝트가 하반기에 큰 성과로 이어지며, 특히 7~9월에 커리어의 전환점이 될 수 있는 기회가 찾아옵니다. 새로운 기술이나 트렌드를 학습하면 경쟁력이 크게 높아집니다.',
      재성: '실질적인 성과를 내기 좋은 해입니다. 영업, 마케팅, 투자, 경영 분야에서 성과가 돋보이며, 숫자로 증명할 수 있는 결과물을 만들어내는 것이 핵심입니다. 상반기에는 기반을 다지고, 하반기에 본격적으로 성과를 창출하세요. 거래처나 클라이언트와의 관계가 중요한 시기이니 인맥 관리에 신경 쓰세요. 이직보다는 현재 위치에서 성과를 극대화하는 것이 유리하며, 10~11월에 중요한 프로젝트가 성공적으로 마무리될 것입니다.',
      관성: '승진이나 직급 상승의 기회가 있는 해입니다. 조직 내에서 인정받고 더 큰 책임을 맡게 되며, 이를 잘 수행하면 장기적으로 커리어에 큰 도움이 됩니다. 3~5월에 새로운 보직이나 프로젝트 리더 역할을 맡을 수 있으며, 7~9월에는 중요한 결정을 내려야 하는 순간이 옵니다. 상사와의 관계가 핵심이니, 보고와 소통을 철저히 하세요. 공무원, 대기업, 공공기관 종사자에게 특히 좋은 운이 따르는 해입니다.',
      인성: '학습과 자격증 취득에 좋은 해입니다. 전문성을 높이면 커리어에 큰 도움이 되며, 특히 상반기에 시작한 공부가 하반기에 구체적인 성과(합격, 수료, 인증)로 나타납니다. 연구직, 교육직, 기술직 종사자에게 특히 유리한 해이며, 해외 연수나 파견 기회가 생길 수도 있습니다. 현재 업무에서 새로운 방법론이나 기술을 도입하면 효율이 크게 올라가며, 이를 통해 조직 내 전문가로 자리매김할 수 있습니다.',
    };
    fortune.career = careerMap[relation] || '꾸준한 노력이 성과로 이어집니다.';

    // 사업운
    const businessMap: Record<string, string> = {
      비겁: '올해는 1인 창업이나 소규모 사업에 유리한 해입니다. 파트너십보다는 독자적인 운영이 좋은 결과를 가져오며, 특히 개인의 전문성을 살린 서비스업이나 컨설팅 분야에서 두각을 나타낼 수 있습니다. 공동 사업이나 동업은 의견 충돌이 생길 수 있으니 신중하게 판단하세요. 상반기에 사업 기반을 다지고, 하반기에 본격적으로 매출을 올리는 전략이 효과적입니다. 경쟁사 분석보다 자신만의 차별화 포인트를 찾는 데 집중하세요. 온라인 마케팅과 SNS 활용이 고객 확보의 핵심 채널이 됩니다.',
      식상: '창의적인 아이템으로 사업을 시작하기 좋은 해입니다. 콘텐츠, 디자인, F&B, 교육 등 감성과 아이디어가 중요한 분야에서 성공 확률이 높습니다. 트렌드에 민감한 사업 아이템이 유리하며, 특히 MZ세대를 타깃으로 한 사업이 좋은 반응을 얻을 수 있습니다. 3~5월에 사업 아이디어를 구체화하고, 6~8월에 런칭하면 시장 반응이 좋습니다. 브랜딩과 스토리텔링에 투자하면 경쟁사 대비 확실한 차별화가 가능합니다. 초기 투자는 최소화하고, 시장 반응을 보며 단계적으로 확장하세요.',
      재성: '사업 확장과 신규 투자에 가장 유리한 해입니다. 기존 사업자는 매출 증대와 새로운 시장 개척의 기회가 오며, 예비 창업자는 프랜차이즈나 검증된 사업 모델로 시작하는 것이 안전합니다. 부동산, 유통, 무역 분야에서 특히 좋은 기운이 감돕니다. 4~6월에 중요한 계약이나 거래가 성사될 수 있고, 9~11월에 매출이 정점에 달합니다. 다만 과도한 차입이나 무리한 확장은 피하고, 현금 흐름 관리를 철저히 하세요. 신뢰할 수 있는 세무사나 재무 컨설턴트의 조언이 큰 도움이 됩니다.',
      관성: '조직적이고 체계적인 사업 운영이 빛을 발하는 해입니다. 법인 설립, 인허가 사업, 관공서 관련 사업에 유리하며, 정부 지원 사업이나 공공 프로젝트 수주 기회가 있습니다. 사업 확장보다는 내부 시스템 정비와 인력 관리에 집중하면 장기적으로 큰 효과를 봅니다. 상반기에 사업 계획을 체계적으로 수립하고, 하반기에 실행하세요. 법률 자문이나 특허 등록 등 제도적 보호장치를 마련하는 것이 중요하며, 직원 복지와 조직 문화 개선에 투자하면 이직률이 낮아지고 생산성이 높아집니다.',
      인성: '기술 기반 사업이나 교육 사업에 유리한 해입니다. IT, 에듀테크, 온라인 강의, 출판 등 지식과 기술을 활용한 사업이 좋은 성과를 냅니다. 올해는 사업을 급격히 키우기보다 핵심 역량을 강화하고 전문성을 깊이 있게 다지는 시기로 활용하세요. R&D 투자나 신기술 도입이 향후 3~5년간 사업의 경쟁력을 좌우합니다. 멘토링 프로그램이나 업계 네트워킹에 적극 참여하면 귀중한 사업 파트너를 만날 수 있습니다. 상반기에 학습하고, 하반기에 적용하는 전략이 효과적입니다.',
    };
    fortune.business = businessMap[relation] || '신중한 계획과 실행이 사업 성공의 열쇠입니다.';

    // 건강운
    const healthMap: Record<string, string> = {
      비겁: '활동량이 많아지는 해이므로 체력 관리가 중요합니다. 규칙적인 운동을 추천하며, 특히 근력 운동과 유산소를 병행하면 좋습니다. 상반기에는 과로로 인한 피로 누적에 주의하고, 하반기에는 관절이나 근골격계 건강에 신경 쓰세요. 주 3회 이상 운동하는 습관을 들이면 체력이 크게 향상됩니다. 음주와 흡연을 줄이고, 충분한 수분 섭취가 중요합니다.',
      식상: '스트레스 관리가 건강의 핵심인 해입니다. 감정 기복이 클 수 있으니 취미 활동이나 명상으로 마음을 다스리세요. 소화기 계통이 약해질 수 있으니 자극적인 음식은 피하고, 규칙적인 식사를 하세요. 4~6월에 알레르기나 피부 트러블이 생길 수 있으니 미리 관리하세요. 요가, 필라테스, 수영 등 심신을 함께 다스리는 운동이 특히 효과적입니다. 충분한 수면이 면역력 유지의 핵심입니다.',
      재성: '과로에 주의해야 하는 해입니다. 일과 휴식의 균형이 무엇보다 중요하며, 주말에는 반드시 쉬는 시간을 확보하세요. 간 건강과 눈 건강에 특히 신경 쓰고, 장시간 모니터 작업 시 정기적으로 휴식을 취하세요. 3~5월과 9~10월에 건강 검진을 받으면 좋으며, 과음과 야근을 최대한 줄이세요. 주 2~3회 가벼운 산책이나 조깅이 체력 유지에 큰 도움이 됩니다.',
      관성: '정신적 압박과 스트레스가 건강에 영향을 줄 수 있는 해입니다. 명상, 산책, 자연 속 활동으로 마음을 다스리세요. 혈압, 심장, 순환기 계통 건강에 주의하고, 규칙적인 건강 검진을 받으세요. 상반기에 수면 장애가 생길 수 있으니 취침 전 전자기기 사용을 줄이고, 따뜻한 차를 마시는 습관이 도움이 됩니다. 주말에는 가급적 업무에서 완전히 벗어나 심신을 회복하세요.',
      인성: '소화기 건강과 면역력 관리가 중요한 해입니다. 규칙적인 식사와 충분한 수면이 기본이며, 과식과 야식은 피하세요. 상반기에 감기나 기관지 질환에 걸리기 쉬우니 환절기 건강 관리에 신경 쓰세요. 비타민과 영양제 복용이 도움이 되며, 7~8월에는 냉방병에 주의하세요. 정기적인 건강 검진을 통해 작은 이상도 조기에 발견하는 것이 중요합니다. 걷기 명상이나 산림욕이 심신 건강에 특히 효과적입니다.',
    };
    fortune.health = healthMap[relation] || '건강 관리에 신경 쓰면 좋은 해입니다.';

    // 조언
    const adviceMap: Record<string, string> = {
      비겁: '올해의 핵심 키워드는 "자립"과 "겸손"입니다. 나만의 길을 걸어가되, 주변의 조언도 귀 기울이세요. 성공은 혼자 이루는 것이 아니라 함께 만들어가는 것임을 기억하세요. 경쟁에서 이기는 것보다 자신의 성장에 집중하면 결과는 자연스럽게 따라옵니다. 매일 감사 일기를 쓰거나, 하루 30분 독서 습관을 들이면 인생의 흐름이 달라질 것입니다.',
      식상: '올해의 핵심 키워드는 "표현"과 "실행"입니다. 머릿속 아이디어를 행동으로 옮기세요. 완벽하지 않아도 시작하는 것이 중요합니다. 창의적인 활동에 시간을 투자하면 예상치 못한 기회가 찾아옵니다. 일기 쓰기, 블로그, 그림 그리기 등 자기표현의 채널을 하나 이상 유지하세요. 감정에 솔직하되 충동적이지 않은 균형이 올해 성공의 비결입니다.',
      재성: '올해의 핵심 키워드는 "기회 포착"과 "절제"입니다. 기회가 왔을 때 과감하게 잡되, 무리한 투자나 과소비는 반드시 피하세요. 재무 목표를 구체적으로 세우고 매월 점검하는 습관이 큰 차이를 만듭니다. "돈을 쓰는 것도 실력"이라는 마음가짐으로 가치 있는 곳에 투자하세요. 가계부 작성이나 재무 앱 활용이 올해 재물운을 극대화하는 데 큰 도움이 됩니다.',
      관성: '올해의 핵심 키워드는 "책임"과 "신뢰"입니다. 원칙을 지키면서도 유연함을 잃지 마세요. 인간관계에서의 배려와 소통이 큰 힘이 되며, 특히 후배나 부하직원을 잘 챙기면 예상치 못한 도움을 받게 됩니다. 리더로서의 자질을 키우되, 독단적이지 않은 포용력이 중요합니다. 주기적으로 자신을 돌아보는 시간을 가지며, 감정보다 이성적 판단을 우선시하세요.',
      인성: '올해의 핵심 키워드는 "배움"과 "성장"입니다. 배움을 게을리하지 마세요. 올해 쌓은 지식과 경험이 내년의 큰 자산이 됩니다. 하루 30분이라도 독서나 학습에 투자하면 1년 후 놀라운 변화를 경험하게 됩니다. 멘토를 찾고, 좋은 사람들과 교류하세요. 조급해하지 말고 한 걸음씩 꾸준히 나아가면 결국 원하는 곳에 도달하게 됩니다. 마음의 평화를 유지하는 것이 모든 운의 근본입니다.',
    };
    fortune.advice = adviceMap[relation] || '긍정적인 마음으로 한 해를 보내세요.';

    // ===== 지지(띠), 오행 분포, 신강/신약에 따른 보충 분석 =====
    const feData = saju.interpretation?.fiveElements || { dominant: '목', lacking: '금', wood: 2, fire: 2, earth: 2, metal: 1, water: 1 };
    const tfData = saju.interpretation?.totalFortune || { destinyType: '중화', destinyNumber: 50, coreElement: '수', avoidElement: '금' };
    const dayJiji = saju.dayPillar?.지지 || '자';

    // 띠(년지) 기반 보충
    const birthJiji = saju.yearPillar?.지지 || '자';
    const zodiacMap: Record<string, string> = {
      자: '쥐띠', 축: '소띠', 인: '호랑이띠', 묘: '토끼띠', 진: '용띠', 사: '뱀띠',
      오: '말띠', 미: '양띠', 신: '원숭이띠', 유: '닭띠', 술: '개띠', 해: '돼지띠',
    };
    const zodiac = zodiacMap[birthJiji] || '쥐띠';
    const yearJijiName = zodiacMap[fortune.yearPillar.지지] || '';

    // 띠 궁합 (삼합/육합/충)
    const samhap: Record<string, string[]> = {
      자: ['진', '신'], 축: ['사', '유'], 인: ['오', '술'], 묘: ['미', '해'],
      진: ['자', '신'], 사: ['축', '유'], 오: ['인', '술'], 미: ['묘', '해'],
      신: ['자', '진'], 유: ['축', '사'], 술: ['인', '오'], 해: ['묘', '미'],
    };
    const yukhap: Record<string, string> = {
      자: '축', 축: '자', 인: '해', 묘: '술', 진: '유', 사: '신',
      오: '미', 미: '오', 신: '사', 유: '진', 술: '묘', 해: '인',
    };
    const chung: Record<string, string> = {
      자: '오', 축: '미', 인: '신', 묘: '유', 진: '술', 사: '해',
      오: '자', 미: '축', 신: '인', 유: '묘', 술: '진', 해: '사',
    };

    const yearJijiKey = fortune.yearPillar.지지;
    let zodiacRelation = '';
    if (samhap[birthJiji]?.includes(yearJijiKey)) {
      zodiacRelation = '삼합';
    } else if (yukhap[birthJiji] === yearJijiKey) {
      zodiacRelation = '육합';
    } else if (chung[birthJiji] === yearJijiKey) {
      zodiacRelation = '충';
    }

    let zodiacExtra = '';
    if (zodiacRelation === '삼합') {
      zodiacExtra = ` ${zodiac}인 당신에게 올해는 삼합(三合)의 기운이 작용하여 전반적으로 순탄한 흐름이 이어집니다. 귀인의 도움을 받기 쉬우며, 중요한 결정에서 좋은 결과를 얻을 수 있습니다. 팀 프로젝트나 협업에서 특히 시너지가 발휘되는 해입니다.`;
    } else if (zodiacRelation === '육합') {
      zodiacExtra = ` ${zodiac}인 당신에게 올해는 육합(六合)의 기운이 작용하여 대인관계가 매우 원만해지는 해입니다. 새로운 파트너십이나 인연이 큰 행운을 가져다주며, 결혼이나 계약 등 두 사람 간의 약속이 좋은 결과로 이어집니다. 주변 사람들의 호의에 감사하는 마음을 잊지 마세요.`;
    } else if (zodiacRelation === '충') {
      zodiacExtra = ` ${zodiac}인 당신에게 올해는 충(沖)의 기운이 있어 변동과 변화가 많은 해입니다. 이사, 이직, 여행 등 움직임이 잦아질 수 있으며, 예상치 못한 상황에 대비해야 합니다. 다만 충의 기운을 잘 활용하면 정체된 상황을 타개하고 새로운 국면을 열 수 있는 기회가 됩니다. 큰 변화 앞에서 침착함을 유지하세요.`;
    } else {
      zodiacExtra = ` ${zodiac}인 당신에게 올해는 평온한 흐름이 이어지며, 자신의 페이스를 유지하는 것이 중요합니다. 급격한 변화보다는 꾸준한 노력이 빛을 발하는 해입니다.`;
    }

    // 신강/신약 보충
    let destinyExtra = '';
    const destinyNum = tfData.destinyNumber || 50;
    if (destinyNum >= 65) {
      destinyExtra = ' 신강(身強)한 사주를 가진 당신은 올해 강한 추진력과 실행력이 장점이 됩니다. 적극적으로 새로운 도전을 시도하되, 지나친 고집이나 독단은 주의하세요. 재성(재물)이나 관성(직장) 방면의 활동이 에너지를 잘 소모시켜 균형을 맞춰줍니다. 봉사 활동이나 타인을 돕는 일이 운을 더 좋게 만듭니다.';
    } else if (destinyNum <= 35) {
      destinyExtra = ' 신약(身弱)한 사주를 가진 당신은 올해 체력 관리와 심리적 안정이 무엇보다 중요합니다. 무리한 일정보다 효율적인 시간 관리를 하고, 자신을 지지해주는 사람들과 가까이 지내세요. 인성(배움)이나 비겁(자기 강화) 방면의 활동이 기운을 보충해줍니다. 명상이나 규칙적인 운동이 큰 도움이 됩니다.';
    } else {
      destinyExtra = ' 중화(中和)에 가까운 사주를 가진 당신은 올해 균형 잡힌 에너지를 활용할 수 있습니다. 어느 한쪽에 치우치지 않고 다방면으로 활동하는 것이 좋으며, 새로운 분야에 도전해도 안정적인 결과를 얻을 수 있습니다.';
    }

    // 오행 부족/과다 보충
    let elementExtra = '';
    const lacking = feData.lacking || '';
    const dominant = feData.dominant || '';
    const elementAdvice: Record<string, string> = {
      목: '올해는 초록색 계열의 옷이나 소품을 활용하고, 산책이나 등산 등 자연 속 활동이 부족한 목(木)의 기운을 보충해줍니다. 동쪽 방향이 길하며, 새벽 시간대(03~07시)의 활동이 운을 높여줍니다.',
      화: '올해는 빨간색이나 주황색 계열을 활용하고, 운동이나 사교 활동으로 부족한 화(火)의 기운을 채우세요. 남쪽 방향이 길하며, 한낮(11~13시)의 활동이 운을 높여줍니다.',
      토: '올해는 노란색이나 베이지 계열을 활용하고, 안정적인 루틴과 규칙적인 생활이 부족한 토(土)의 기운을 보충합니다. 중앙이 길하며, 환절기 건강 관리에 특히 신경 쓰세요.',
      금: '올해는 흰색이나 은색 계열을 활용하고, 정리정돈이나 단순화가 부족한 금(金)의 기운을 채워줍니다. 서쪽 방향이 길하며, 저녁 시간대(17~19시)의 활동이 운을 높여줍니다.',
      수: '올해는 검정색이나 파란색 계열을 활용하고, 독서나 명상 등 조용한 활동이 부족한 수(水)의 기운을 보충합니다. 북쪽 방향이 길하며, 밤 시간대(21~23시)의 휴식이 운을 높여줍니다.',
    };
    if (lacking) {
      const lackingFirst = lacking.split(',')[0]?.trim();
      elementExtra = ' ' + (elementAdvice[lackingFirst] || '');
    }

    let dominantWarning = '';
    const dominantAdvice: Record<string, string> = {
      목: '목(木)의 기운이 과다하여 화를 잘 내거나 성급해질 수 있습니다. 인내심을 기르고, 결정 전에 한 번 더 생각하는 습관이 필요합니다.',
      화: '화(火)의 기운이 과다하여 감정 기복이 클 수 있습니다. 차분한 환경에서 생각을 정리하는 시간을 갖고, 충동적인 결정을 피하세요.',
      토: '토(土)의 기운이 과다하여 우유부단해지거나 고민이 많아질 수 있습니다. 결단력을 키우고, 행동으로 옮기는 연습이 필요합니다.',
      금: '금(金)의 기운이 과다하여 완벽주의나 비판적 성향이 강해질 수 있습니다. 유연한 사고와 타인에 대한 관용이 올해의 과제입니다.',
      수: '수(水)의 기운이 과다하여 생각이 많아지고 우울해질 수 있습니다. 활동적인 취미를 갖고, 사람들과 어울리는 시간을 늘리세요.',
    };
    if (dominant) {
      const dominantFirst = dominant.split(',')[0]?.trim();
      dominantWarning = ' ' + (dominantAdvice[dominantFirst] || '');
    }

    // 각 항목에 보충 내용 추가
    fortune.summary += zodiacExtra;
    fortune.overall += destinyExtra + dominantWarning;
    fortune.wealth += elementExtra;
    fortune.advice += destinyExtra;

    // 용신/기신 기반 보충
    const coreEl = tfData.coreElement || '';
    const avoidEl = tfData.avoidElement || '';
    if (coreEl) {
      const coreAdvice: Record<string, string> = {
        목: ' 용신이 목(木)이므로 올해 나무와 관련된 환경(공원, 숲, 식물)에서 좋은 기운을 받을 수 있습니다. 목재 가구나 초록색 인테리어가 행운을 가져옵니다.',
        화: ' 용신이 화(火)이므로 올해 따뜻하고 밝은 환경에서 좋은 기운을 받습니다. 붉은 계열의 소품이나 조명이 운을 높여줍니다.',
        토: ' 용신이 토(土)이므로 올해 안정적이고 편안한 환경이 행운을 가져옵니다. 도자기, 돌, 흙 관련 취미가 기운을 보충해줍니다.',
        금: ' 용신이 금(金)이므로 올해 깔끔하고 정돈된 환경에서 좋은 기운을 받습니다. 금속 소재의 액세서리나 인테리어가 행운의 아이템입니다.',
        수: ' 용신이 수(水)이므로 올해 물 가까이에서 좋은 기운을 받습니다. 수족관, 분수, 해변 여행 등이 운을 높여줍니다.',
      };
      fortune.health += coreAdvice[coreEl] || '';
    }

    if (avoidEl) {
      const avoidAdvice: Record<string, string> = {
        목: ' 기신이 목(木)이므로 올해 과도한 경쟁이나 성급한 확장은 피하세요.',
        화: ' 기신이 화(火)이므로 올해 감정적인 충돌이나 과격한 활동은 자제하세요.',
        토: ' 기신이 토(土)이므로 올해 지나친 고민이나 우유부단함을 경계하세요.',
        금: ' 기신이 금(金)이므로 올해 지나친 완벽주의나 비판적 태도를 줄이세요.',
        수: ' 기신이 수(水)이므로 올해 과도한 음주나 불규칙한 생활 습관을 경계하세요.',
      };
      fortune.business += avoidAdvice[avoidEl] || '';
    }

    // 행운 요소
    const colors = { 목: '초록색', 화: '빨간색', 토: '노란색', 금: '흰색', 수: '검정색' };
    const directions = { 목: '동쪽', 화: '남쪽', 토: '중앙', 금: '서쪽', 수: '북쪽' };
    const fe = saju.interpretation?.fiveElements || { lacking: '수' };
    fortune.luckyColor = colors[fe.lacking] || '파란색';
    const cheonganOrder = ['갑','을','병','정','무','기','경','신','임','계'];
    fortune.luckyNumber = ((year + cheonganOrder.indexOf(dayMaster)) % 9) + 1;
    fortune.luckyDirection = directions[fe.lacking] || '동쪽';

    // 월별 하이라이트
    fortune.monthlyHighlight = this.generateMonthlyHighlight(saju, year);

    return fortune;
  }

  private getElement(cheongan: string): string {
    const map: Record<string, string> = {
      갑: '목', 을: '목', 병: '화', 정: '화', 무: '토',
      기: '토', 경: '금', 신: '금', 임: '수', 계: '수',
    };
    return map[cheongan] || '토';
  }

  private getElementRelation(dayElement: string, yearElement: string): string {
    const cycle = ['목', '화', '토', '금', '수'];
    const di = cycle.indexOf(dayElement);
    const yi = cycle.indexOf(yearElement);
    if (di === -1 || yi === -1) return '비겁';

    if (di === yi) return '비겁';
    if ((di + 1) % 5 === yi) return '식상';
    if ((di + 2) % 5 === yi) return '재성';
    if ((di + 3) % 5 === yi) return '관성';
    return '인성';
  }

  private generateMonthlyHighlight(saju: Saju, year: number): { month: number; description: string }[] {
    const dayMaster = saju.dayPillar?.천간 || '갑';
    const dayElement = this.일간풀이[dayMaster]?.element || '목';
    const highlights: { month: number; description: string }[] = [];

    const monthElements = ['토', '목', '목', '토', '화', '화', '토', '금', '금', '토', '수', '수'];
    const monthNames = ['1월(축월)', '2월(인월)', '3월(묘월)', '4월(진월)', '5월(사월)', '6월(오월)', '7월(미월)', '8월(신월)', '9월(유월)', '10월(술월)', '11월(해월)', '12월(자월)'];
    const seasons = ['겨울', '봄', '봄', '봄', '여름', '여름', '여름', '가을', '가을', '가을', '겨울', '겨울'];

    const detailedDescs: Record<string, Record<number, string>> = {
      비겁: {
        1: '새해 계획을 세우고 목표를 정하기에 좋은 달입니다. 자기 자신에게 집중하며 내면의 에너지를 충전하세요. 재물운은 평이하나 불필요한 지출을 줄이면 여유가 생깁니다. 건강은 규칙적인 생활 리듬을 잡는 것이 중요합니다.',
        2: '독립적인 프로젝트를 시작하기 좋은 시기입니다. 경쟁자가 나타날 수 있으나 이를 통해 성장합니다. 연애운은 자신만의 매력을 어필하면 좋은 반응을 얻을 수 있습니다. 운동을 시작하면 꾸준히 이어갈 수 있는 달입니다.',
        3: '활동적인 에너지가 넘치는 달입니다. 새로운 도전을 망설이지 마세요. 재물운은 자기 실력으로 벌어들이는 수입이 늘어나며, 대인관계에서 자신감이 빛납니다. 봄나들이나 등산이 기운을 북돋워줍니다.',
        4: '주도적인 역할을 맡게 되는 달입니다. 리더십을 발휘하되 독단은 피하세요. 소규모 투자에 좋은 기회가 있으며, 가족이나 가까운 사람과의 유대가 깊어집니다. 관절 건강에 신경 쓰세요.',
        5: '개인 능력이 인정받는 달입니다. 자격증 시험이나 면접에 유리하며, 프리랜서 활동이 활발해집니다. 연애운은 당당한 모습이 이성에게 매력적으로 다가갑니다. 자외선 차단에 신경 쓰세요.',
        6: '경쟁이 치열해지지만 실력으로 승부할 수 있는 달입니다. 체력 소모가 크니 충분한 휴식을 취하세요. 재물운은 안정적이며, 저축을 시작하면 좋습니다. 더위를 피해 실내 활동을 권합니다.',
        7: '중간 점검의 시기입니다. 상반기를 돌아보고 하반기 전략을 수정하세요. 예상치 못한 지출이 있을 수 있으니 비상금을 준비하세요. 수분 보충과 냉방병 예방이 중요합니다.',
        8: '새로운 기회가 찾아오는 달입니다. 적극적으로 나서면 좋은 결과를 얻습니다. 투자보다는 자기 사업에 집중하는 것이 유리하며, 대인관계가 넓어지는 시기입니다. 가을 환절기 건강에 주의하세요.',
        9: '한 해의 성과가 가시화되기 시작하는 달입니다. 꾸준히 해온 일이 인정받으며, 재물운도 상승합니다. 로맨틱한 만남의 기회가 있으며, 야외 활동이 기분 전환에 좋습니다.',
        10: '결실을 맺는 달입니다. 중요한 프로젝트를 마무리하고, 재정을 정리하세요. 직장에서 좋은 평가를 받을 수 있으며, 연말 계획을 미리 세우면 유리합니다. 피로 누적에 주의하세요.',
        11: '내면을 돌아보는 시간을 가지세요. 불필요한 인간관계를 정리하고, 진정으로 소중한 사람들에게 집중하세요. 재물운은 안정적이며, 연말 보너스나 추가 수입이 기대됩니다.',
        12: '한 해를 마무리하며 내년을 준비하는 달입니다. 올해의 성과를 정리하고, 감사한 사람들에게 마음을 전하세요. 과식과 음주를 줄이고, 충분한 휴식으로 에너지를 재충전하세요.',
      },
      식상: {
        1: '새해와 함께 창의적 영감이 넘치는 달입니다. 새로운 취미나 프로젝트를 구상하기에 최적입니다. 감성이 풍부해져 예술적 활동에 몰입할 수 있으며, SNS나 블로그 활동이 좋은 반응을 얻습니다. 따뜻한 차와 함께 명상하면 아이디어가 샘솟습니다.',
        2: '표현력이 극대화되는 달입니다. 발표, 프레젠테이션, 면접 등에서 빛을 발합니다. 글쓰기나 영상 제작을 시작하면 좋은 결과를 얻으며, 연애운도 상승합니다. 목과 기관지 건강에 신경 쓰세요.',
        3: '봄의 활기와 함께 아이디어가 현실이 되는 달입니다. 사이드 프로젝트를 런칭하거나 콘텐츠를 공개하기 좋습니다. 새로운 인연이 찾아올 수 있으며, 모임이나 파티에서 인기를 끕니다. 꽃가루 알레르기에 주의하세요.',
        4: '감성적인 교류가 활발한 달입니다. 친구, 동료와의 대화에서 좋은 아이디어가 나오며, 협업 프로젝트가 순조롭습니다. 재물운은 창의적 활동을 통한 부수입이 기대됩니다. 스트레스 해소를 위한 취미 활동을 추천합니다.',
        5: '재능이 빛나는 달입니다. 공모전, 오디션, 포트폴리오 제출 등에 유리하며, 독창적인 시도가 좋은 평가를 받습니다. 연애운은 솔직한 감정 표현이 관계를 진전시킵니다. 피부 관리에 신경 쓰세요.',
        6: '에너지가 넘치지만 감정 기복에 주의해야 하는 달입니다. 중요한 결정은 감정이 안정된 후에 내리세요. 여행이나 문화 체험이 영감을 줍니다. 더위로 인한 수면 장애에 주의하고 시원한 환경을 만드세요.',
        7: '내면을 정리하고 재충전하는 달입니다. 무리한 일정보다 질적인 활동에 집중하세요. 독서나 영화 감상이 새로운 아이디어의 원천이 됩니다. 소화기 건강에 주의하고 가벼운 식사를 권합니다.',
        8: '다시 활기를 되찾는 달입니다. 상반기에 구상한 프로젝트를 본격적으로 실행하세요. 사람들과의 교류에서 예상치 못한 기회가 생기며, 재물운도 회복됩니다. 규칙적인 운동을 시작하기 좋은 시기입니다.',
        9: '창작 활동에서 큰 성과를 낼 수 있는 달입니다. 작품 완성, 콘텐츠 발행, 브랜딩 활동이 좋은 결과를 가져옵니다. 로맨틱한 분위기가 무르익으며, 커플은 여행을 계획하면 좋습니다.',
        10: '표현한 것들이 인정받는 수확의 달입니다. 그동안의 노력이 결실을 맺고, 주변의 칭찬과 격려가 이어집니다. 재물운이 상승하며, 새로운 수입원이 확정될 수 있습니다. 환절기 감기에 주의하세요.',
        11: '내년을 위한 새로운 구상을 시작하세요. 올해의 경험을 바탕으로 더 큰 그림을 그릴 수 있습니다. 연말 모임에서 뜻밖의 인연을 만날 수 있습니다. 실내 습도 관리에 신경 쓰세요.',
        12: '한 해의 감성을 정리하는 달입니다. 감사 편지를 쓰거나 주변에 마음을 전하면 관계가 더 깊어집니다. 연말 이벤트나 파티에서 주인공이 될 수 있습니다. 과음과 야식에 주의하세요.',
      },
      재성: {
        1: '올해 재무 계획을 꼼꼼히 세우는 달입니다. 연간 예산을 정하고 투자 목표를 설정하세요. 충동 구매를 자제하고, 가계부 작성을 시작하면 한 해 내내 도움이 됩니다. 신년 세일에 현혹되지 말고 필요한 것만 구매하세요.',
        2: '새로운 수입원을 탐색하기 좋은 달입니다. 부업이나 재테크 공부를 시작하면 좋으며, 금융 세미나 참석이 도움이 됩니다. 소개팅이나 모임에서 좋은 인연을 만날 수 있습니다. 봄 환절기 면역력 관리에 신경 쓰세요.',
        3: '적극적인 경제활동이 좋은 결과를 가져오는 달입니다. 영업, 거래, 계약 체결에 유리하며, 오래 고민하던 투자를 실행하기 좋습니다. 대인관계가 넓어지며 비즈니스 인맥이 형성됩니다. 야외 활동이 스트레스 해소에 효과적입니다.',
        4: '재물이 들어오기 시작하는 달입니다. 예상치 못한 보너스나 부수입이 생길 수 있으며, 중고 물품 판매도 좋은 결과를 가져옵니다. 커플은 함께 재무 목표를 세우면 관계가 안정됩니다. 간 건강에 신경 쓰세요.',
        5: '투자에 유리한 달입니다. 다만 분산 투자를 원칙으로 하고, 전문가 조언을 참고하세요. 자기 사업을 하는 사람은 마케팅에 집중하면 매출이 오릅니다. 대인관계에서 관대함이 장기적 이익을 가져옵니다.',
        6: '지출 관리가 중요한 달입니다. 여름 휴가비를 미리 계획하고, 불필요한 구독 서비스를 정리하세요. 직장에서 성과 평가가 좋아 상반기 인센티브가 기대됩니다. 냉방 환경에서 건강 관리에 주의하세요.',
        7: '중간 재정 점검의 시기입니다. 상반기 지출을 분석하고 하반기 예산을 조정하세요. 부동산 관련 정보를 수집하기 좋으며, 장기 투자 계획을 세우면 유리합니다. 여름 더위에 체력 관리가 중요합니다.',
        8: '재물운이 다시 상승하는 달입니다. 하반기 사업 확장이나 새로운 프로젝트 시작에 좋습니다. 거래처와의 관계가 돈독해지며, 신규 고객 유치가 수월합니다. 가을 건강 검진을 예약하세요.',
        9: '올해 재물운의 정점입니다. 중요한 계약이나 거래를 이 달에 성사시키면 최상의 결과를 얻습니다. 부동산 매매나 큰 금액의 결정에 유리합니다. 커플은 결혼이나 동거를 구체적으로 논의하기 좋습니다.',
        10: '수확의 달입니다. 그동안의 경제활동이 결실을 맺으며, 저축 목표를 달성할 수 있습니다. 연말 보너스 활용 계획을 세우고, 세금 절세 전략을 점검하세요. 피로 누적에 주의하고 충분히 쉬세요.',
        11: '안정적인 재정 관리에 집중하는 달입니다. 연말 지출이 늘어나기 전에 예산을 확보하세요. 13월의 월급(연말정산)을 위한 서류를 미리 준비하면 좋습니다. 면역력 관리에 신경 쓰세요.',
        12: '한 해의 재정을 마무리하는 달입니다. 올해의 투자 수익을 정산하고, 내년 재무 계획을 세우세요. 감사한 사람들에게 적절한 선물을 준비하되 과소비는 피하세요. 연말 모임은 건강을 해치지 않는 선에서 즐기세요.',
      },
      관성: {
        1: '올해 업무 목표를 설정하고 조직 내 포지셔닝을 점검하는 달입니다. 상사에게 좋은 인상을 남길 수 있는 기회가 있으며, 연초 미팅이나 회의에서 적극적으로 발언하세요. 건강 검진을 미리 예약하면 좋습니다.',
        2: '새로운 업무나 프로젝트를 맡게 될 수 있습니다. 책임감을 가지고 성실히 수행하면 상반기 내 좋은 평가로 이어집니다. 직장 동료와의 관계가 중요해지는 시기이니 소통에 신경 쓰세요. 봄철 스트레칭으로 몸을 풀어주세요.',
        3: '리더십을 발휘할 기회가 오는 달입니다. 팀을 이끌거나 중요한 발표를 맡게 될 수 있으며, 침착하고 자신감 있는 모습이 좋은 결과를 가져옵니다. 재물운은 안정적이며, 불필요한 외식을 줄이면 저축이 늘어납니다.',
        4: '조직 내 정치적 상황에 주의가 필요한 달입니다. 중립적 입장을 유지하되, 원칙은 지키세요. 보고서 작성이나 기획안 제출에서 꼼꼼함이 빛을 발합니다. 봄 피로에 주의하고 비타민을 보충하세요.',
        5: '승진이나 새로운 직책 부여의 기회가 있는 달입니다. 그동안의 노력이 인정받는 시기이니 겸손하게 수용하세요. 업무 관련 교육이나 세미나 참석이 커리어에 큰 도움이 됩니다. 눈 건강에 신경 쓰세요.',
        6: '업무 강도가 높아지는 달입니다. 효율적인 시간 관리와 우선순위 설정이 핵심입니다. 상반기 성과를 정리하고 하반기 계획을 보고하면 좋은 평가를 받습니다. 스트레스 관리를 위해 주말에는 완전히 쉬세요.',
        7: '중간 평가의 시기입니다. 상반기 실적을 점검하고 부족한 부분을 보완하세요. 직장 내 멘토를 찾거나 선배의 조언을 구하면 하반기에 큰 도움이 됩니다. 냉방으로 인한 두통이나 근육통에 주의하세요.',
        8: '중요한 결정을 내려야 하는 달입니다. 이직, 부서 이동, 프로젝트 참여 여부 등 커리어에 영향을 미치는 선택이 있을 수 있습니다. 신중하되 기회를 놓치지 마세요. 규칙적인 운동으로 체력을 키우세요.',
        9: '조직 내 입지가 공고해지는 달입니다. 후배나 팀원에게 신뢰를 얻으며, 상사에게도 인정받습니다. 업무 관련 자격증 취득이나 교육 이수가 승진에 유리하게 작용합니다. 가을 산행이 심신 안정에 좋습니다.',
        10: '한 해의 성과가 공식적으로 인정받는 달입니다. 인사 평가에서 좋은 결과가 기대되며, 연봉 협상이나 계약 갱신에 유리합니다. 동료에게 감사를 표현하면 팀 분위기가 좋아집니다. 환절기 감기에 조심하세요.',
        11: '내년을 위한 커리어 전략을 세우는 달입니다. 업계 동향을 파악하고, 자기 발전 계획을 구체화하세요. 연말 프로젝트를 깔끔하게 마무리하면 좋은 인상을 남깁니다. 수면의 질을 높이는 데 신경 쓰세요.',
        12: '한 해를 마무리하며 성과를 정리하는 달입니다. 연말 회식이나 모임에서 좋은 인간관계를 유지하세요. 올해의 경험을 바탕으로 내년 목표를 설정하면 좋습니다. 과음과 과식을 피하고 건강하게 마무리하세요.',
      },
      인성: {
        1: '새해 학습 계획을 세우기에 최적의 달입니다. 온라인 강의 등록, 독서 목록 작성, 스터디 모임 가입 등을 추천합니다. 지적 호기심이 높아지는 시기이니 새로운 분야를 탐색해보세요. 따뜻한 음료와 함께 책 읽는 시간이 마음을 풍요롭게 합니다.',
        2: '본격적인 학습이 시작되는 달입니다. 자격증 시험을 준비하거나 새로운 기술을 배우기 좋습니다. 멘토나 선생님을 만날 수 있는 귀한 시기이니 적극적으로 조언을 구하세요. 눈 건강과 자세 교정에 신경 쓰세요.',
        3: '배운 것을 실제로 적용해보는 달입니다. 이론 학습에서 실습으로 전환하면 이해도가 크게 높아집니다. 독서 모임이나 토론 그룹 활동이 시야를 넓혀줍니다. 봄기운을 받으며 야외에서 공부하면 효율이 올라갑니다.',
        4: '깊은 사고와 성찰의 달입니다. 복잡한 문제의 본질을 파악하는 통찰력이 빛나며, 연구나 분석 업무에서 탁월한 성과를 냅니다. 부모님이나 어르신의 조언이 큰 도움이 됩니다. 소화기 건강에 주의하세요.',
        5: '학습 성과가 나타나기 시작하는 달입니다. 시험, 발표, 논문 제출 등에서 좋은 결과가 기대됩니다. 해외 연수나 어학 공부에 특히 유리한 시기입니다. 야외 활동과 학습을 병행하면 집중력이 높아집니다.',
        6: '정신적 에너지가 높아지지만 과로에 주의해야 하는 달입니다. 공부와 휴식의 균형을 맞추고, 머리를 식히는 시간을 충분히 가지세요. 규칙적인 수면이 기억력과 학습 효율에 큰 영향을 미칩니다.',
        7: '상반기 학습을 복습하고 정리하는 달입니다. 노트를 다시 읽고, 부족한 부분을 보완하세요. 도서관이나 조용한 카페에서의 공부가 효과적입니다. 냉방 환경에서 목과 어깨 건강에 주의하세요.',
        8: '새로운 학습 방법을 시도하기 좋은 달입니다. AI 도구, 온라인 플랫폼, 실습 위주 학습 등 다양한 방법을 실험해보세요. 스터디 그룹에서 뜻이 맞는 동료를 만날 수 있습니다. 가을 환절기 건강에 주의하세요.',
        9: '학습의 결실을 맺는 달입니다. 자격증 시험 합격, 프로젝트 완성, 논문 통과 등 구체적인 성과가 기대됩니다. 배운 지식을 다른 사람에게 가르치면 이해가 더 깊어집니다. 걷기 명상이 마음을 안정시킵니다.',
        10: '전문성이 인정받는 달입니다. 학습한 내용을 업무에 적용하면 좋은 평가를 받으며, 강의나 멘토링 기회가 올 수 있습니다. 내년 학습 계획을 미리 세우면 유리합니다. 면역력 강화에 신경 쓰세요.',
        11: '깊은 내면의 성장이 이루어지는 달입니다. 철학, 심리학, 영성 관련 서적이 큰 깨달음을 줍니다. 삶의 방향에 대한 중요한 통찰을 얻을 수 있으며, 이를 바탕으로 내년의 큰 계획을 세우세요.',
        12: '한 해의 배움을 정리하고 감사하는 달입니다. 올해 읽은 책, 배운 기술, 만난 스승을 돌아보며 성장을 느껴보세요. 연말에는 마음을 비우고 내년을 위한 에너지를 충전하세요. 따뜻한 음식과 충분한 수면이 중요합니다.',
      },
    };

    for (let m = 1; m <= 12; m++) {
      const mElement = monthElements[m - 1];
      const rel = this.getElementRelation(dayElement, mElement);

      const desc = detailedDescs[rel]?.[m] || '평온하고 안정적인 달입니다. 현재의 흐름을 유지하며 꾸준히 나아가세요.';
      highlights.push({
        month: m,
        description: desc,
      });
    }

    return highlights;
  }
}
