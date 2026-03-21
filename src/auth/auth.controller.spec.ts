import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('AuthController', () => {
  let controller: AuthController;
  const mockAuthService = {
    register: jest.fn(),
    login: jest.fn(),
    findById: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: mockAuthService }],
    }).compile();

    controller = module.get<AuthController>(AuthController);
    jest.clearAllMocks();
  });

  it('should register a user', async () => {
    mockAuthService.register.mockResolvedValue({ accessToken: 'token123' });
    const result = await controller.register({
      username: 'test',
      password: 'pass',
    });
    expect(mockAuthService.register).toHaveBeenCalledWith('test', 'pass');
    expect(result).toEqual({ accessToken: 'token123' });
  });

  it('should login a user', async () => {
    mockAuthService.login.mockResolvedValue({ accessToken: 'token456' });
    const result = await controller.login({
      username: 'test',
      password: 'pass',
    });
    expect(mockAuthService.login).toHaveBeenCalledWith('test', 'pass');
    expect(result).toEqual({ accessToken: 'token456' });
  });

  it('should return current user info', async () => {
    mockAuthService.findById.mockResolvedValue({
      id: 1,
      username: 'test',
      profileId: 5,
    });
    const req = { user: { userId: 1, username: 'test' } };
    const result = await controller.getMe(req);
    expect(mockAuthService.findById).toHaveBeenCalledWith(1);
    expect(result).toEqual({ id: 1, username: 'test', profileId: 5 });
  });
});
