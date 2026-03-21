import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { UserEntity } from '../entity/user.entity';

jest.mock('bcryptjs', () => ({
  hash: jest.fn().mockResolvedValue('hashed_password'),
  compare: jest.fn(),
}));

import * as bcrypt from 'bcryptjs';

describe('AuthService', () => {
  let service: AuthService;
  let userRepository: Record<string, jest.Mock>;
  let jwtService: { sign: jest.Mock; verify: jest.Mock };

  const mockUser: Partial<UserEntity> = {
    id: 1,
    username: 'testuser',
    password: 'hashed_password',
    profileId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    userRepository = {
      findOneBy: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      update: jest.fn(),
    };

    jwtService = {
      sign: jest.fn().mockReturnValue('mock_token'),
      verify: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: getRepositoryToken(UserEntity), useValue: userRepository },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);

    jest.clearAllMocks();
    (bcrypt.hash as jest.Mock).mockResolvedValue('hashed_password');
  });

  describe('register', () => {
    it('should create user with hashed password and return token', async () => {
      userRepository.findOneBy.mockResolvedValue(null);
      const createdUser = { ...mockUser };
      userRepository.create.mockReturnValue(createdUser);
      userRepository.save.mockResolvedValue(createdUser);

      const result = await service.register('testuser', 'password123');

      expect(result).toEqual({ accessToken: 'mock_token' });
      expect(bcrypt.hash).toHaveBeenCalledWith('password123', 10);
      expect(userRepository.create).toHaveBeenCalledWith({
        username: 'testuser',
        password: 'hashed_password',
        profileId: null,
      });
      expect(userRepository.save).toHaveBeenCalledWith(createdUser);
      expect(jwtService.sign).toHaveBeenCalledWith({
        sub: mockUser.id,
        username: mockUser.username,
      });
    });

    it('should throw ConflictException for duplicate username', async () => {
      userRepository.findOneBy.mockResolvedValue(mockUser);

      await expect(service.register('testuser', 'password123')).rejects.toThrow(ConflictException);
      expect(userRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('should authenticate user and return token', async () => {
      userRepository.findOneBy.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      const result = await service.login('testuser', 'password123');

      expect(result).toEqual({ accessToken: 'mock_token' });
      expect(bcrypt.compare).toHaveBeenCalledWith('password123', 'hashed_password');
      expect(jwtService.sign).toHaveBeenCalledWith({
        sub: mockUser.id,
        username: mockUser.username,
      });
    });

    it('should handle hardcoded user/1234 login when user exists', async () => {
      const hardcodedUser = { ...mockUser, username: 'user', id: 99 };
      userRepository.findOneBy.mockResolvedValue(hardcodedUser);

      const result = await service.login('user', '1234');

      expect(result).toEqual({ accessToken: 'mock_token' });
      expect(jwtService.sign).toHaveBeenCalledWith({
        sub: 99,
        username: 'user',
      });
      // bcrypt.compare should NOT be called for hardcoded user
      expect(bcrypt.compare).not.toHaveBeenCalled();
    });

    it('should handle hardcoded user/1234 login when user does not exist', async () => {
      userRepository.findOneBy.mockResolvedValue(null);
      const newUser = { ...mockUser, username: 'user', id: 50 };
      userRepository.create.mockReturnValue(newUser);
      userRepository.save.mockResolvedValue(newUser);

      const result = await service.login('user', '1234');

      expect(result).toEqual({ accessToken: 'mock_token' });
      expect(userRepository.create).toHaveBeenCalledWith({
        username: 'user',
        password: 'hashed_password',
        profileId: null,
      });
      expect(userRepository.save).toHaveBeenCalledWith(newUser);
    });

    it('should throw UnauthorizedException for non-existent user', async () => {
      userRepository.findOneBy.mockResolvedValue(null);

      await expect(service.login('nonexistent', 'pass')).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException for wrong password', async () => {
      userRepository.findOneBy.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(service.login('testuser', 'wrongpass')).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('findById', () => {
    it('should return user by id', async () => {
      userRepository.findOneBy.mockResolvedValue(mockUser);

      const result = await service.findById(1);

      expect(result).toEqual(mockUser);
      expect(userRepository.findOneBy).toHaveBeenCalledWith({ id: 1 });
    });

    it('should return null when user not found', async () => {
      userRepository.findOneBy.mockResolvedValue(null);

      const result = await service.findById(999);

      expect(result).toBeNull();
    });
  });

  describe('findByUsername', () => {
    it('should return user by username', async () => {
      userRepository.findOneBy.mockResolvedValue(mockUser);

      const result = await service.findByUsername('testuser');

      expect(result).toEqual(mockUser);
      expect(userRepository.findOneBy).toHaveBeenCalledWith({ username: 'testuser' });
    });

    it('should return null when username not found', async () => {
      userRepository.findOneBy.mockResolvedValue(null);

      const result = await service.findByUsername('unknown');

      expect(result).toBeNull();
    });
  });

  describe('setProfileId', () => {
    it('should update user profileId', async () => {
      userRepository.update.mockResolvedValue({ affected: 1 });

      await service.setProfileId(1, 5);

      expect(userRepository.update).toHaveBeenCalledWith(1, { profileId: 5 });
    });

    it('should set profileId to null', async () => {
      userRepository.update.mockResolvedValue({ affected: 1 });

      await service.setProfileId(1, null);

      expect(userRepository.update).toHaveBeenCalledWith(1, { profileId: null });
    });
  });

  describe('createDemoUser', () => {
    it('should return existing user if found (idempotent)', async () => {
      const existingUser = { ...mockUser, username: 'demo1' };
      userRepository.findOneBy.mockResolvedValue(existingUser);

      const result = await service.createDemoUser('demo1', 'demo1');

      expect(result).toEqual(existingUser);
      expect(userRepository.save).not.toHaveBeenCalled();
      expect(bcrypt.hash).not.toHaveBeenCalled();
    });

    it('should create new demo user if not found', async () => {
      userRepository.findOneBy.mockResolvedValue(null);
      const newUser = { ...mockUser, username: 'demo1', id: 10 };
      userRepository.create.mockReturnValue(newUser);
      userRepository.save.mockResolvedValue(newUser);

      const result = await service.createDemoUser('demo1', 'demo1');

      expect(result).toEqual(newUser);
      expect(bcrypt.hash).toHaveBeenCalledWith('demo1', 10);
      expect(userRepository.create).toHaveBeenCalledWith({
        username: 'demo1',
        password: 'hashed_password',
        profileId: null,
      });
      expect(userRepository.save).toHaveBeenCalledWith(newUser);
    });
  });
});
