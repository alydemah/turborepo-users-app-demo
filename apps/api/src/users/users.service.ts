import {
  Injectable,
  NotFoundException,
  OnModuleInit,
  OnModuleDestroy,
  Logger,
} from '@nestjs/common';
import type { CreateUserDto, UserDto, PaginatedResponse } from '@repo/shared';
import { defer, race, Subject, timer } from 'rxjs';
import { concatMap, map, retry, take } from 'rxjs/operators';
import * as fs from 'fs';
import * as path from 'path';

interface WriteOperation {
  users: Record<string, unknown>[];
  resolve: () => void;
  reject: (error: Error) => void;
}

/**
 * Service for managing users with robust file-based persistence
 * Handles messy existing data and ensures data integrity on writes
 * Uses RxJS to serialize write operations with retry and timeout
 * Normalizes data to match UserDto contract
 * Logs data quality issues in existing data
 * Provides paginated fetching of users
 * Creates new users with automatic ID assignment
 * Ensures atomic writes via temp file + rename
 * Implements OnModuleInit to load data on startup
 */
@Injectable()
export class UsersService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(UsersService.name);

  // Existing data, may have typos and inconsistencies
  // But new data will have consistent shape
  private users: Record<string, unknown>[] = [];

  private readonly dataFilePath: string;

  // Queue-based write Subject for serializing write operations
  private writeQueue = new Subject<WriteOperation>();

  // Configs for write operations
  private readonly WRITE_TIMEOUT_MS = 5000; // 5 second timeout
  private readonly MAX_RETRIES = 3;
  private readonly RETRY_DELAY_MS = 100; // Base delay for retries

  constructor() {
    this.logger.log('UsersService initialized');
    this.dataFilePath = path.join(process.cwd(), 'data', 'users.json');
    this.initializeWriteQueue();
  }

  async onModuleInit() {
    await this.loadUsers();
  }

  onModuleDestroy() {
    this.writeQueue.complete();
  }

  /**
   * Initialize the RxJS-based write queue
   * Uses concatMap to process writes sequentially
   */
  private initializeWriteQueue(): void {
    this.logger.log('Initializing write queue');
    this.writeQueue
      .pipe(
        // Process each write operation sequentially
        concatMap((operation) => this.processWriteOperation(operation)),
      )
      .subscribe({
        error: (err) => {
          this.logger.error('Write queue error:', err);
        },
      });
  }

  /**
   * Process a single write operation with retry and timeout
   */
  private processWriteOperation(operation: WriteOperation) {
    this.logger.debug('Processing write operation');
    return race(
      // The actual write operation with retry logic
      this.executeWriteWithRetry(operation.users).pipe(
        map(() => {
          operation.resolve();
          return true;
        }),
      ),
      // Timeout - reject if write takes too long
      timer(this.WRITE_TIMEOUT_MS).pipe(
        take(1),
        map(() => {
          const error = new Error(
            `Write operation timed out after ${this.WRITE_TIMEOUT_MS}ms`,
          );
          operation.reject(error);
          throw error;
        }),
      ),
    );
  }

  /**
   * Execute the file write with retry logic
   * Uses defer() to create a new Observable that executes writeToFile on subscription
   */
  private executeWriteWithRetry(users: Record<string, unknown>[]) {
    this.logger.debug('Executing write with retry');
    return defer(() => this.writeToFile(users)).pipe(
      // Retry with retry strategy
      retry({
        count: this.MAX_RETRIES,
        delay: (error, retryCount) => {
          const delay = this.RETRY_DELAY_MS * Math.pow(2, retryCount - 1);
          this.logger.warn(
            `Write failed (attempt ${retryCount}/${this.MAX_RETRIES}), retrying in ${delay}ms: ${error.message}`,
          );
          return timer(delay);
        },
      }),
    );
  }

  /**
   * Actual file write operation wrapped in Observable
   */
  private writeToFile(users: Record<string, unknown>[]): Promise<void> {
    this.logger.debug('Writing users to file');
    return new Promise((resolve, reject) => {
      try {
        const dataDir = path.dirname(this.dataFilePath);
        if (!fs.existsSync(dataDir)) {
          this.logger.debug('Creating data directory:', dataDir);
          fs.mkdirSync(dataDir, { recursive: true });
        }

        // Write to temp file first, then rename (atomic operation)
        const tempPath = `${this.dataFilePath}.tmp`;
        fs.writeFileSync(tempPath, JSON.stringify(users, null, 2), 'utf-8');
        fs.renameSync(tempPath, this.dataFilePath);

        this.logger.debug('Successfully wrote users to file');
        resolve();
      } catch (error) {
        this.logger.error('Error writing to file:', error);
        reject(error);
      }
    });
  }

  /**
   * Queue a write operation and wait for completion
   */
  private async saveUsers(): Promise<void> {
    return new Promise((resolve, reject) => {
      const operation: WriteOperation = {
        users: [...this.users], // Clone to avoid mutations during write
        resolve,
        reject,
      };

      this.writeQueue.next(operation);
    });
  }

  private async loadUsers(): Promise<void> {
    try {
      this.logger.log('Loading users from file:', this.dataFilePath);
      const dataDir = path.dirname(this.dataFilePath);
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }

      if (fs.existsSync(this.dataFilePath)) {
        const data = fs.readFileSync(this.dataFilePath, 'utf-8');
        this.users = JSON.parse(data);
        this.logger.log(`Loaded ${this.users.length} users from file`);

        // Log inconsistency in existing data for logging purposes
        let issueCount = 0;
        this.users.forEach((user: Record<string, unknown>) => {
          const issues: string[] = [];


          if (!user.firstName && user['fistName'])
            issues.push("typo 'fistName'");
          if (!user.birthDate && user['birthDtae'])
            issues.push("typo 'birthDtae'");
          if (!user.firstName && !user['fistName'])
            issues.push('missing firstName');
          if (!user.email) issues.push('missing email');
          if (user.birthDate && isNaN(Date.parse(user.birthDate as string)))
            issues.push('invalid birthDate');

          if (issues.length > 0) {
            this.logger.warn(`User ${user.id}: ${issues.join(', ')}`);
            issueCount++;
          }
        });

        if (issueCount > 0) {
          this.logger.warn(`Data quality: ${issueCount} users have issues`);
        }
      } else {
        this.users = [];
        await this.saveUsers();
        this.logger.log('Created new users file');
      }
    } catch (error) {
      this.logger.error('Error loading users:', error);
      this.users = [];
    }
  }

  /**
   * Normalize raw data to match UserDto contract
   * Handles typos and type coercion from messy source data
   */
  private normalizeUser(raw: Record<string, unknown>): UserDto {
    return {
      id: Number(raw['id']),
      firstName: String(raw['firstName'] || raw['fistName'] || ''),
      lastName: String(raw['lastName'] || ''),
      email: String(raw['email'] || ''),
      birthDate: (raw['birthDate'] || raw['birthDtae']) as string | undefined,
      phoneNumber: raw['phoneNumber'] as string | undefined,
      role: raw['role'] as 'admin' | 'editor' | 'viewer',
    };
  }

  /**
   * Fetch paginated users
   * @param page Current page number
   * @param limit Number of items per page
   * @returns PaginatedResponse<UserDto>
   */
  async findAll(
    page: number,
    limit: number,
  ): Promise<PaginatedResponse<UserDto>> {
    this.logger.log(`Fetching users - page: ${page}, limit: ${limit}`);
    const total = this.users.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;
    const end = start + limit;

    const data = this.users.slice(start, end).map((u) => this.normalizeUser(u));

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages,
      },
    };
  }

  async findOne(id: number): Promise<UserDto> {
    this.logger.log(`Fetching user with ID: ${id}`);
    const user = this.users.find((u) => Number(u['id']) === id);
    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }
    return this.normalizeUser(user);
  }

  async create(createUserDto: CreateUserDto): Promise<UserDto> {
    this.logger.log(
      `Creating new user with data: ${JSON.stringify(createUserDto)}`,
    );
    const maxId = this.users.reduce(
      (max, u) => Math.max(max, Number(u['id'])),
      0,
    );
    const newUser: UserDto = {
      id: maxId + 1,
      ...createUserDto,
    };

    this.users.push(newUser as unknown as Record<string, unknown>);

    try {
      await this.saveUsers();
    } catch (error) {
      // Rollback on failure
      this.users.pop();
      this.logger.error('Failed to create user, rolled back:', error);
      throw error;
    }

    this.logger.log(`Created user with ID: ${newUser.id}`);
    return newUser;
  }
}
