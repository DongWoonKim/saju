import { Saju } from './saju.model';

export class User {
  id: number;
  username: string;
  password: string;
  profileId: number | null;
}

export class Profile {
  id: number;
  userId: number;
  name: string;
  gender: 'male' | 'female';
  birthDate: string;
  birthTime: string;
  bio: string;
  interests: string[];
  saju: Saju;
  profileImageUrl?: string | null;
  createdAt: Date;
}

export class CreateProfileRequest {
  name: string;
  gender: 'male' | 'female';
  birthDate: string;
  birthTime: string;
  bio: string;
  interests: string[];
}
