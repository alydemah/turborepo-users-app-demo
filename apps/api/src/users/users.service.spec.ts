import { Test, TestingModule } from '@nestjs/testing';
import { Logger, NotFoundException } from '@nestjs/common';
import { UsersService } from './users.service';
import * as fs from 'fs';

// Mock fs module
jest.mock('fs');
const mockFs = fs as jest.Mocked<typeof fs>;

// Suppress logger output during tests
jest.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
jest.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
jest.spyOn(Logger.prototype, 'debug').mockImplementation(() => {});

describe('UsersService', () => {
  let service: UsersService;

  const mockUsers = [
    {
      id: 1,
      firstName: 'John',
      lastName: 'Doe',
      email: 'john@example.com',
      phoneNumber: '123-456-7890',
      birthDate: '1990-01-15',
      role: 'admin' as const,
    },
    {
      id: 2,
      firstName: 'Jane',
      lastName: 'Smith',
      email: 'jane@example.com',
      role: 'viewer' as const,
    },
  ];

  beforeEach(async () => {
    jest.clearAllMocks();
    jest.useFakeTimers();

    // Default mock implementations
    mockFs.existsSync.mockReturnValue(true);
    mockFs.readFileSync.mockReturnValue(JSON.stringify(mockUsers));
    mockFs.writeFileSync.mockImplementation(() => {});
    mockFs.renameSync.mockImplementation(() => {});
    mockFs.mkdirSync.mockImplementation(() => undefined);

    const module: TestingModule = await Test.createTestingModule({
      providers: [UsersService],
    }).compile();

    service = module.get<UsersService>(UsersService);
    await service.onModuleInit();
  });

  afterEach(() => {
    jest.useRealTimers();
    service.onModuleDestroy();
  });

  describe('findAll', () => {
    it('should return all users from memory', async () => {
      const result = await service.findAll(1, 10);
      expect(result.data).toHaveLength(2);
      expect(result.data[0].firstName).toBe('John');
      expect(result.meta.total).toBe(2);
      expect(result.meta.page).toBe(1);
      expect(result.meta.limit).toBe(10);
    });
  });

  describe('findOne', () => {
    it('should return a user by id', async () => {
      const result = await service.findOne(1);
      expect(result.firstName).toBe('John');
    });

    it('should throw NotFoundException for non-existent user', async () => {
      await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('should create a new user with auto-incremented id', async () => {
      const newUser = {
        firstName: 'Bob',
        lastName: 'Wilson',
        email: 'bob@example.com',
        role: 'viewer' as const,
      };

      const createPromise = service.create(newUser);
      await jest.runAllTimersAsync();
      const result = await createPromise;

      expect(result.id).toBe(3);
      expect(result.firstName).toBe('Bob');
    });

    it('should persist user to file', async () => {
      const createPromise = service.create({
        firstName: 'Test',
        lastName: 'User',
        email: 'test@example.com',
        role: 'viewer' as const,
      });
      await jest.runAllTimersAsync();
      await createPromise;

      expect(mockFs.writeFileSync).toHaveBeenCalled();
      expect(mockFs.renameSync).toHaveBeenCalled();
    });
  });

  describe('File Persistence', () => {
    it('should load users from file on init', () => {
      expect(mockFs.readFileSync).toHaveBeenCalled();
    });

    it('should handle corrupted JSON gracefully', async () => {
      mockFs.readFileSync.mockReturnValue('{ invalid }');

      const module = await Test.createTestingModule({
        providers: [UsersService],
      }).compile();

      const newService = module.get<UsersService>(UsersService);
      await newService.onModuleInit();

      const users = await newService.findAll(1, 10);
      expect(users.data).toEqual([]);
      expect(users.meta.total).toBe(0);
      newService.onModuleDestroy();
    });

    it('should use atomic write (temp file + rename)', async () => {
      
      const createPromise = service.create({
        firstName: 'Atomic',
        lastName: 'Test',
        email: 'atomic@test.com',
        role: 'viewer' as const,
      });
      await jest.runAllTimersAsync();
      await createPromise;

      expect(mockFs.writeFileSync).toHaveBeenCalledWith(
        expect.stringContaining('.tmp'),
        expect.any(String),
        'utf-8',
      );
      expect(mockFs.renameSync).toHaveBeenCalled();
    });
  });

  describe('Queue & Retry', () => {
    beforeEach(() => {
      jest.useRealTimers();
    });

    afterEach(() => {
      jest.useFakeTimers();
    });

    it('should retry on transient failure', async () => {
      let attempts = 0;
      mockFs.writeFileSync.mockImplementation(() => {
        attempts++;
        if (attempts < 3) throw new Error('Transient failure');
      });

      const result = await service.create({
        firstName: 'Retry',
        lastName: 'Test',
        email: 'retry@test.com',
        role: 'viewer' as const,
      });

      expect(result.firstName).toBe('Retry');
      expect(attempts).toBe(3);
    }, 10000);

    it('should process writes sequentially', async () => {
      jest.useFakeTimers();
      const writeOrder: number[] = [];
      let counter = 0;

      mockFs.writeFileSync.mockImplementation(() => {
        writeOrder.push(++counter);
      });

      const promises = [
        service.create({ firstName: 'A', lastName: 'A', email: 'a@test.com', role: 'viewer' }),
        service.create({ firstName: 'B', lastName: 'B', email: 'b@test.com', role: 'viewer' }),
      ];

      await jest.runAllTimersAsync();
      await Promise.all(promises);

      expect(writeOrder).toEqual([1, 2]);
    });
  });
});
