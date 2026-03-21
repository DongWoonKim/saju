import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { NotificationGateway } from './notification.gateway';

describe('NotificationGateway', () => {
  let gateway: NotificationGateway;
  let jwtService: jest.Mocked<JwtService>;

  const createMockSocket = (overrides: any = {}) => ({
    handshake: {
      auth: {},
      headers: {},
      ...overrides.handshake,
    },
    data: {},
    join: jest.fn(),
    disconnect: jest.fn(),
    ...overrides,
  });

  const createMockServer = () => ({
    to: jest.fn().mockReturnThis(),
    emit: jest.fn(),
  });

  beforeEach(async () => {
    const mockJwtService = {
      verify: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationGateway,
        { provide: JwtService, useValue: mockJwtService },
      ],
    }).compile();

    gateway = module.get<NotificationGateway>(NotificationGateway);
    jwtService = module.get(JwtService);
  });

  it('should be defined', () => {
    expect(gateway).toBeDefined();
  });

  describe('handleConnection', () => {
    it('should verify token from auth, join user room', async () => {
      const client = createMockSocket({
        handshake: {
          auth: { token: 'valid-token' },
          headers: {},
        },
      });

      jwtService.verify.mockReturnValue({ sub: 42 });

      await gateway.handleConnection(client as any);

      expect(jwtService.verify).toHaveBeenCalledWith('valid-token');
      expect(client.data.userId).toBe(42);
      expect(client.join).toHaveBeenCalledWith('user_42');
      expect(client.disconnect).not.toHaveBeenCalled();
    });

    it('should verify token from authorization header', async () => {
      const client = createMockSocket({
        handshake: {
          auth: {},
          headers: { authorization: 'Bearer header-token' },
        },
      });

      jwtService.verify.mockReturnValue({ sub: 7 });

      await gateway.handleConnection(client as any);

      expect(jwtService.verify).toHaveBeenCalledWith('header-token');
      expect(client.data.userId).toBe(7);
      expect(client.join).toHaveBeenCalledWith('user_7');
    });

    it('should prefer auth token over authorization header', async () => {
      const client = createMockSocket({
        handshake: {
          auth: { token: 'auth-token' },
          headers: { authorization: 'Bearer header-token' },
        },
      });

      jwtService.verify.mockReturnValue({ sub: 10 });

      await gateway.handleConnection(client as any);

      expect(jwtService.verify).toHaveBeenCalledWith('auth-token');
    });

    it('should disconnect if no token is provided', async () => {
      const client = createMockSocket({
        handshake: {
          auth: {},
          headers: {},
        },
      });

      await gateway.handleConnection(client as any);

      expect(client.disconnect).toHaveBeenCalled();
      expect(jwtService.verify).not.toHaveBeenCalled();
    });

    it('should disconnect on invalid token (verify throws)', async () => {
      const client = createMockSocket({
        handshake: {
          auth: { token: 'invalid-token' },
          headers: {},
        },
      });

      jwtService.verify.mockImplementation(() => {
        throw new Error('Invalid token');
      });

      await gateway.handleConnection(client as any);

      expect(client.disconnect).toHaveBeenCalled();
    });
  });

  describe('handleDisconnect', () => {
    it('should log disconnection when userId exists', () => {
      const client = createMockSocket();
      client.data.userId = 5;

      // Should not throw
      gateway.handleDisconnect(client as any);
    });

    it('should handle disconnect when no userId in data', () => {
      const client = createMockSocket();

      // Should not throw
      gateway.handleDisconnect(client as any);
    });
  });

  describe('sendToUser', () => {
    it('should emit notification to the correct user room', () => {
      const mockServer = createMockServer();
      gateway.server = mockServer as any;

      const payload = { type: 'date_request', message: '새로운 만남 요청' };

      gateway.sendToUser(42, payload);

      expect(mockServer.to).toHaveBeenCalledWith('user_42');
      expect(mockServer.emit).toHaveBeenCalledWith('notification', payload);
    });

    it('should emit to different user rooms', () => {
      const mockServer = createMockServer();
      gateway.server = mockServer as any;

      gateway.sendToUser(1, { type: 'test' });
      gateway.sendToUser(2, { type: 'test2' });

      expect(mockServer.to).toHaveBeenCalledWith('user_1');
      expect(mockServer.to).toHaveBeenCalledWith('user_2');
    });
  });
});
