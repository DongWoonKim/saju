export class CreateDateRequestDto {
  receiverId: number;
  message?: string;
}

export class RespondDateRequestDto {
  status: 'accepted' | 'rejected';
}
