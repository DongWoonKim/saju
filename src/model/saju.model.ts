export class Saju {
  name: string;
  birthDate: string;
  birthTime: string;
  gender: string;
  yearPillar: Pillar;
  monthPillar: Pillar;
  dayPillar: Pillar;
  timePillar: Pillar;
  interpretation: SajuInterpretation;
}

export class Pillar {
  천간: string;
  지지: string;
  천간한자: string;
  지지한자: string;
  오행: string;
}

export class SajuInterpretation {
  dayMaster: DayMasterInfo;
  fiveElements: FiveElementsAnalysis;
  overall: string[];
  career: string;
  relationship: string;
  health: string;
  advice: string;
  majorCycles: MajorCycle[];
  totalFortune: TotalFortune;
}

export class DayMasterInfo {
  element: string;
  name: string;
  hanja: string;
  personality: string[];
  strengths: string[];
  weaknesses: string[];
}

export class FiveElementsAnalysis {
  wood: number;
  fire: number;
  earth: number;
  metal: number;
  water: number;
  dominant: string;
  lacking: string;
  balance: string;
}

export class MajorCycle {
  startAge: number;
  endAge: number;
  pillar: Pillar;
  description: string;
  rating: string;
  career: string;
  relationship: string;
  health: string;
}

export class TotalFortune {
  summary: string;
  lifePath: string;
  peakPeriods: string;
  cautionPeriods: string;
  destinyNumber: number;
  destinyType: string;
  coreElement: string;
  avoidElement: string;
  wealth: string;
  love: string;
  careerPath: string;
  familyFortune: string;
}

export class YearlyFortune {
  year: number;
  yearPillar: Pillar;
  summary: string;
  overall: string;
  wealth: string;
  love: string;
  career: string;
  business: string;
  health: string;
  advice: string;
  luckyColor: string;
  luckyNumber: number;
  luckyDirection: string;
  monthlyHighlight: { month: number; description: string }[];
}

export class SajuRequest {
  name: string;
  birthDate: string;
  birthTime: string;
  gender: 'male' | 'female';
}
