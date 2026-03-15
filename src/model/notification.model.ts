export class NotificationResponse {
  id: number;
  userId: number;
  type: string;
  dateRequestId: number;
  message: string;
  isRead: boolean;
  createdAt: Date;
  senderName?: string;
}
