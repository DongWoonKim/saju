import { Test, TestingModule } from '@nestjs/testing';
import { DateRequestController } from './date-request.controller';
import { DateRequestService } from '../service/date-request.service';

describe('DateRequestController', () => {
  let controller: DateRequestController;
  let dateRequestService: jest.Mocked<DateRequestService>;

  const mockReq = { user: { userId: 1 } };

  beforeEach(async () => {
    const mockDateRequestService = {
      create: jest.fn(),
      respond: jest.fn(),
      getSent: jest.fn(),
      getReceived: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [DateRequestController],
      providers: [
        { provide: DateRequestService, useValue: mockDateRequestService },
      ],
    }).compile();

    controller = module.get<DateRequestController>(DateRequestController);
    dateRequestService = module.get(DateRequestService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should extract userId from req.user and call service.create', () => {
      const dto = { receiverId: 2, message: '만나고 싶어요' };
      const mockResult = { id: 1, senderId: 1, receiverId: 2, message: '만나고 싶어요', status: 'pending' };

      dateRequestService.create.mockReturnValue(mockResult as any);

      const result = controller.create(mockReq, dto);

      expect(dateRequestService.create).toHaveBeenCalledWith(1, 2, '만나고 싶어요');
      expect(result).toBe(mockResult);
    });

    it('should handle dto without optional message', () => {
      const dto = { receiverId: 2 };
      const mockResult = { id: 1, senderId: 1, receiverId: 2, status: 'pending' };

      dateRequestService.create.mockReturnValue(mockResult as any);

      const result = controller.create(mockReq, dto as any);

      expect(dateRequestService.create).toHaveBeenCalledWith(1, 2, undefined);
      expect(result).toBe(mockResult);
    });
  });

  describe('respond', () => {
    it('should parse id and call service.respond', () => {
      const dto = { status: 'accepted' as const };
      const mockResult = { id: 5, status: 'accepted' };

      dateRequestService.respond.mockReturnValue(mockResult as any);

      const result = controller.respond(mockReq, '5', dto);

      expect(dateRequestService.respond).toHaveBeenCalledWith(5, 1, 'accepted');
      expect(result).toBe(mockResult);
    });

    it('should handle rejected status', () => {
      const dto = { status: 'rejected' as const };
      const mockResult = { id: 3, status: 'rejected' };

      dateRequestService.respond.mockReturnValue(mockResult as any);

      const result = controller.respond(mockReq, '3', dto);

      expect(dateRequestService.respond).toHaveBeenCalledWith(3, 1, 'rejected');
      expect(result).toBe(mockResult);
    });
  });

  describe('getSent', () => {
    it('should call service.getSent with userId', () => {
      const mockSent = [{ id: 1, receiverId: 2 }];
      dateRequestService.getSent.mockReturnValue(mockSent as any);

      const result = controller.getSent(mockReq);

      expect(dateRequestService.getSent).toHaveBeenCalledWith(1);
      expect(result).toBe(mockSent);
    });
  });

  describe('getReceived', () => {
    it('should call service.getReceived with userId', () => {
      const mockReceived = [{ id: 2, senderId: 3 }];
      dateRequestService.getReceived.mockReturnValue(mockReceived as any);

      const result = controller.getReceived(mockReq);

      expect(dateRequestService.getReceived).toHaveBeenCalledWith(1);
      expect(result).toBe(mockReceived);
    });
  });
});
