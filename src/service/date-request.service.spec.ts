import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { DateRequestService } from './date-request.service';
import { DateRequestEntity } from '../entity/date-request.entity';
import { NotificationEntity } from '../entity/notification.entity';
import { ProfileEntity } from '../entity/profile.entity';
import { NotificationGateway } from '../gateway/notification.gateway';

describe('DateRequestService', () => {
  let service: DateRequestService;
  let dateRequestRepo: Record<string, jest.Mock>;
  let notificationRepo: Record<string, jest.Mock>;
  let profileRepo: Record<string, jest.Mock>;
  let notificationGateway: { sendToUser: jest.Mock };

  const now = new Date();

  beforeEach(async () => {
    dateRequestRepo = {
      find: jest.fn(),
      findOne: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
    };

    notificationRepo = {
      create: jest.fn(),
      save: jest.fn(),
    };

    profileRepo = {
      findOne: jest.fn(),
    };

    notificationGateway = {
      sendToUser: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DateRequestService,
        { provide: getRepositoryToken(DateRequestEntity), useValue: dateRequestRepo },
        { provide: getRepositoryToken(NotificationEntity), useValue: notificationRepo },
        { provide: getRepositoryToken(ProfileEntity), useValue: profileRepo },
        { provide: NotificationGateway, useValue: notificationGateway },
      ],
    }).compile();

    service = module.get<DateRequestService>(DateRequestService);
  });

  describe('create', () => {
    it('should throw BadRequestException for self-request', async () => {
      await expect(service.create(1, 1, 'hello')).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for duplicate pending request', async () => {
      dateRequestRepo.findOne.mockResolvedValue({
        id: 1,
        senderId: 1,
        receiverId: 2,
        status: 'pending',
      });

      await expect(service.create(1, 2, 'hello')).rejects.toThrow(BadRequestException);
    });

    it('should create date request, notification, and send websocket', async () => {
      dateRequestRepo.findOne.mockResolvedValue(null);

      const savedDateRequest = {
        id: 10,
        senderId: 1,
        receiverId: 2,
        message: '만나요!',
        status: 'pending',
      };
      dateRequestRepo.create.mockReturnValue(savedDateRequest);
      dateRequestRepo.save.mockResolvedValue(savedDateRequest);

      profileRepo.findOne.mockResolvedValue({ name: '김서연', userId: 1 });

      const savedNotification = {
        id: 100,
        userId: 2,
        type: 'date_request_received',
        dateRequestId: 10,
        message: '김서연님이 데이트 신청을 보냈습니다.',
        createdAt: now,
      };
      notificationRepo.create.mockReturnValue(savedNotification);
      notificationRepo.save.mockResolvedValue(savedNotification);

      const result = await service.create(1, 2, '만나요!');

      expect(result).toEqual(savedDateRequest);
      expect(dateRequestRepo.create).toHaveBeenCalledWith({
        senderId: 1,
        receiverId: 2,
        message: '만나요!',
        status: 'pending',
      });
      expect(notificationRepo.create).toHaveBeenCalledWith({
        userId: 2,
        type: 'date_request_received',
        dateRequestId: 10,
        message: '김서연님이 데이트 신청을 보냈습니다.',
      });
      expect(notificationGateway.sendToUser).toHaveBeenCalledWith(2, {
        id: 100,
        type: 'date_request_received',
        dateRequestId: 10,
        message: '김서연님이 데이트 신청을 보냈습니다.',
        senderName: '김서연',
        createdAt: now,
      });
    });

    it('should use default sender name when profile not found', async () => {
      dateRequestRepo.findOne.mockResolvedValue(null);

      const savedDateRequest = { id: 10, senderId: 1, receiverId: 2, message: null, status: 'pending' };
      dateRequestRepo.create.mockReturnValue(savedDateRequest);
      dateRequestRepo.save.mockResolvedValue(savedDateRequest);

      profileRepo.findOne.mockResolvedValue(null);

      const savedNotification = {
        id: 100,
        userId: 2,
        type: 'date_request_received',
        dateRequestId: 10,
        message: '알 수 없는 사용자님이 데이트 신청을 보냈습니다.',
        createdAt: now,
      };
      notificationRepo.create.mockReturnValue(savedNotification);
      notificationRepo.save.mockResolvedValue(savedNotification);

      await service.create(1, 2);

      expect(dateRequestRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({ message: null }),
      );
      expect(notificationRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          message: '알 수 없는 사용자님이 데이트 신청을 보냈습니다.',
        }),
      );
    });
  });

  describe('respond', () => {
    it('should throw NotFoundException when date request not found', async () => {
      dateRequestRepo.findOne.mockResolvedValue(null);

      await expect(service.respond(999, 2, 'accepted')).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException when user is not the receiver', async () => {
      dateRequestRepo.findOne.mockResolvedValue({
        id: 1,
        senderId: 1,
        receiverId: 2,
        status: 'pending',
      });

      await expect(service.respond(1, 99, 'accepted')).rejects.toThrow(ForbiddenException);
    });

    it('should throw BadRequestException when request already processed', async () => {
      dateRequestRepo.findOne.mockResolvedValue({
        id: 1,
        senderId: 1,
        receiverId: 2,
        status: 'accepted',
      });

      await expect(service.respond(1, 2, 'accepted')).rejects.toThrow(BadRequestException);
    });

    it('should accept date request and send notification', async () => {
      const dateRequest = {
        id: 1,
        senderId: 1,
        receiverId: 2,
        status: 'pending',
      };
      dateRequestRepo.findOne.mockResolvedValue(dateRequest);
      dateRequestRepo.save.mockResolvedValue({ ...dateRequest, status: 'accepted' });

      profileRepo.findOne.mockResolvedValue({ name: '이준혁', userId: 2 });

      const savedNotification = {
        id: 200,
        userId: 1,
        type: 'date_request_accepted',
        dateRequestId: 1,
        message: '이준혁님이 데이트 신청을 수락했습니다!',
        createdAt: now,
      };
      notificationRepo.create.mockReturnValue(savedNotification);
      notificationRepo.save.mockResolvedValue(savedNotification);

      const result = await service.respond(1, 2, 'accepted');

      expect(result.status).toBe('accepted');
      expect(notificationRepo.create).toHaveBeenCalledWith({
        userId: 1,
        type: 'date_request_accepted',
        dateRequestId: 1,
        message: '이준혁님이 데이트 신청을 수락했습니다!',
      });
      expect(notificationGateway.sendToUser).toHaveBeenCalledWith(1, expect.objectContaining({
        type: 'date_request_accepted',
      }));
    });

    it('should reject date request and send notification', async () => {
      const dateRequest = {
        id: 1,
        senderId: 1,
        receiverId: 2,
        status: 'pending',
      };
      dateRequestRepo.findOne.mockResolvedValue(dateRequest);
      dateRequestRepo.save.mockResolvedValue({ ...dateRequest, status: 'rejected' });

      profileRepo.findOne.mockResolvedValue({ name: '이준혁', userId: 2 });

      const savedNotification = {
        id: 201,
        userId: 1,
        type: 'date_request_rejected',
        dateRequestId: 1,
        message: '이준혁님이 데이트 신청을 거절했습니다.',
        createdAt: now,
      };
      notificationRepo.create.mockReturnValue(savedNotification);
      notificationRepo.save.mockResolvedValue(savedNotification);

      const result = await service.respond(1, 2, 'rejected');

      expect(result.status).toBe('rejected');
      expect(notificationRepo.create).toHaveBeenCalledWith({
        userId: 1,
        type: 'date_request_rejected',
        dateRequestId: 1,
        message: '이준혁님이 데이트 신청을 거절했습니다.',
      });
      expect(notificationGateway.sendToUser).toHaveBeenCalledWith(1, expect.objectContaining({
        type: 'date_request_rejected',
      }));
    });
  });

  describe('getSent', () => {
    it('should return sent date requests with receiver relations', async () => {
      const requests = [
        { id: 1, senderId: 1, receiverId: 2, status: 'pending' },
      ];
      dateRequestRepo.find.mockResolvedValue(requests);

      const result = await service.getSent(1);

      expect(result).toEqual(requests);
      expect(dateRequestRepo.find).toHaveBeenCalledWith({
        where: { senderId: 1 },
        relations: ['receiver'],
        order: { createdAt: 'DESC' },
      });
    });
  });

  describe('getReceived', () => {
    it('should return received date requests with sender relations', async () => {
      const requests = [
        { id: 2, senderId: 3, receiverId: 1, status: 'pending' },
      ];
      dateRequestRepo.find.mockResolvedValue(requests);

      const result = await service.getReceived(1);

      expect(result).toEqual(requests);
      expect(dateRequestRepo.find).toHaveBeenCalledWith({
        where: { receiverId: 1 },
        relations: ['sender'],
        order: { createdAt: 'DESC' },
      });
    });
  });
});
