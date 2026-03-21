import { UnauthorizedException } from '@nestjs/common';
import { JwtStrategy } from './jwt.strategy';

describe('JwtStrategy', () => {
  let strategy: JwtStrategy;
  const mockAuthService = {
    findById: jest.fn(),
  };
  const mockConfigService = {
    get: jest.fn().mockReturnValue('test-secret'),
  };

  beforeEach(() => {
    strategy = new JwtStrategy(mockAuthService as any, mockConfigService as any);
    jest.clearAllMocks();
  });

  it('should return user payload when user exists', async () => {
    mockAuthService.findById.mockResolvedValue({
      id: 1,
      username: 'testuser',
    });
    const result = await strategy.validate({ sub: 1, username: 'testuser' });
    expect(mockAuthService.findById).toHaveBeenCalledWith(1);
    expect(result).toEqual({ userId: 1, username: 'testuser' });
  });

  it('should throw UnauthorizedException when user not found', async () => {
    mockAuthService.findById.mockResolvedValue(null);
    await expect(
      strategy.validate({ sub: 999, username: 'ghost' }),
    ).rejects.toThrow(UnauthorizedException);
  });
});
