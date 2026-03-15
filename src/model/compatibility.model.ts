export class CompatibilityResult {
  profile1Id: number;
  profile2Id: number;
  totalScore: number;
  rating: string;
  categories: CompatibilityCategory[];
  summary: string;
  strengths: string[];
  challenges: string[];
  advice: string;
}

export class CompatibilityCategory {
  name: string;
  score: number;
  maxScore: number;
  description: string;
  details: HarmonyDetail[];
}

export class HarmonyDetail {
  label: string;
  effect: string;
}

export class MatchProfile {
  profileId: number;
  userId: number;
  name: string;
  gender: string;
  birthYear: number;
  dayMasterName: string;
  dominantElement: string;
  compatibilityScore: number;
  rating: string;
  bio: string;
  interests: string[];
}
