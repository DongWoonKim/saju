import { Test, TestingModule } from '@nestjs/testing';
import { NotificationController } from './notification.controller';
import { NotificationService } from '../service/notification.service';

describe('NotificationController', () => {
  let controller: NotificationController;
  let notificationService: jest.Mocked<NotificationService>;

  const mockReq = { user: { userId: 1 } };

  beforeEach(async () => {
    const mockNotificationService = {
      getByUserId: jest.fn(),
      getUnreadCount: jest.fn(),
      markAsRead: jest.fn(),
      markAllAsRead: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [NotificationController],
      providers: [
        { provide: NotificationService, useValue: mockNotificationService },
      ],
    }).compile();

    controller = module.get<NotificationController>(NotificationController);
    notificationService = module.get(NotificationService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getAll', () => {
    it('should call service.getByUserId with userId', () => {
      const mockNotifications = [
        { id: 1, message: '새로운 알림', read: false },
        { id: 2, message: '읽은 알림', read: true },
      ];
      notificationService.getByUserId.mockReturnValue(mockNotifications as any);

      const result = controller.getAll(mockReq);

      expect(notificationService.getByUserId).toHaveBeenCalledWith(1);
      expect(result).toBe(mockNotifications);
    });
  });

  describe('getUnreadCount', () => {
    it('should call service.getUnreadCount with userId', () => {
      notificationService.getUnreadCount.mockReturnValue(5 as any);

      const result = controller.getUnreadCount(mockReq);

      expect(notificationService.getUnreadCount).toHaveBeenCalledWith(1);
      expect(result).toBe(5);
    });
  });

  describe('markAsRead', () => {
    it('should parse id and call service.markAsRead', () => {
      const mockResult = { id: 3, read: true };
      notificationService.markAsRead.mockReturnValue(mockResult as any);

      const result = controller.markAsRead(mockReq, '3');

      expect(notificationService.markAsRead).toHaveBeenCalledWith(3, 1);
      expect(result).toBe(mockResult);
    });

    it('should correctly parse string id to number', () => {
      notificationService.markAsRead.mockReturnValue({} as any);

      controller.markAsRead(mockReq, '42');

      expect(notificationService.markAsRead).toHaveBeenCalledWith(42, 1);
    });
  });

  describe('markAllAsRead', () => {
    it('should call service.markAllAsRead with userId', () => {
      const mockResult = { count: 3 };
      notificationService.markAllAsRead.mockReturnValue(mockResult as any);

      const result = controller.markAllAsRead(mockReq);

      expect(notificationService.markAllAsRead).toHaveBeenCalledWith(1);
      expect(result).toBe(mockResult);
    });
  });
});
