import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';
import { NotificationService } from './notification.service';
import { NotificationEntity } from '../entity/notification.entity';

describe('NotificationService', () => {
  let service: NotificationService;
  let notificationRepo: Record<string, jest.Mock>;

  const now = new Date();

  const mockNotification: Partial<NotificationEntity> = {
    id: 1,
    userId: 10,
    type: 'date_request_received',
    dateRequestId: 5,
    message: '테스트 알림',
    isRead: false,
    createdAt: now,
  };

  beforeEach(async () => {
    notificationRepo = {
      find: jest.fn(),
      findOne: jest.fn(),
      save: jest.fn(),
      count: jest.fn(),
      update: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationService,
        { provide: getRepositoryToken(NotificationEntity), useValue: notificationRepo },
      ],
    }).compile();

    service = module.get<NotificationService>(NotificationService);
  });

  describe('getByUserId', () => {
    it('should return notifications ordered by createdAt DESC', async () => {
      const notifications = [
        mockNotification,
        { ...mockNotification, id: 2 },
      ];
      notificationRepo.find.mockResolvedValue(notifications);

      const result = await service.getByUserId(10);

      expect(result).toEqual(notifications);
      expect(notificationRepo.find).toHaveBeenCalledWith({
        where: { userId: 10 },
        order: { createdAt: 'DESC' },
      });
    });

    it('should return empty array when no notifications', async () => {
      notificationRepo.find.mockResolvedValue([]);

      const result = await service.getByUserId(999);

      expect(result).toEqual([]);
    });
  });

  describe('getUnreadCount', () => {
    it('should return count of unread notifications', async () => {
      notificationRepo.count.mockResolvedValue(5);

      const result = await service.getUnreadCount(10);

      expect(result).toBe(5);
      expect(notificationRepo.count).toHaveBeenCalledWith({
        where: { userId: 10, isRead: false },
      });
    });

    it('should return 0 when all notifications are read', async () => {
      notificationRepo.count.mockResolvedValue(0);

      const result = await service.getUnreadCount(10);

      expect(result).toBe(0);
    });
  });

  describe('markAsRead', () => {
    it('should mark notification as read', async () => {
      const notification = { ...mockNotification, isRead: false } as NotificationEntity;
      notificationRepo.findOne.mockResolvedValue(notification);
      notificationRepo.save.mockResolvedValue({ ...notification, isRead: true });

      const result = await service.markAsRead(1, 10);

      expect(result.isRead).toBe(true);
      expect(notificationRepo.findOne).toHaveBeenCalledWith({
        where: { id: 1, userId: 10 },
      });
      expect(notificationRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({ isRead: true }),
      );
    });

    it('should throw NotFoundException when notification not found', async () => {
      notificationRepo.findOne.mockResolvedValue(null);

      await expect(service.markAsRead(999, 10)).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException when notification belongs to different user', async () => {
      notificationRepo.findOne.mockResolvedValue(null);

      await expect(service.markAsRead(1, 999)).rejects.toThrow(NotFoundException);
    });
  });

  describe('markAllAsRead', () => {
    it('should mark all unread notifications as read', async () => {
      notificationRepo.update.mockResolvedValue({ affected: 3 });

      const result = await service.markAllAsRead(10);

      expect(result).toEqual({ success: true });
      expect(notificationRepo.update).toHaveBeenCalledWith(
        { userId: 10, isRead: false },
        { isRead: true },
      );
    });

    it('should return success even when no unread notifications exist', async () => {
      notificationRepo.update.mockResolvedValue({ affected: 0 });

      const result = await service.markAllAsRead(10);

      expect(result).toEqual({ success: true });
    });
  });
});
