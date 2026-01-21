import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UsePipes,
  DefaultValuePipe,
  Logger,
} from '@nestjs/common';
import { UsersService } from './users.service';
import type { CreateUserDto, UserDto, PaginatedResponse } from '@repo/shared';
import { createUserSchema, DEFAULT_PAGE, DEFAULT_LIMIT } from '@repo/shared';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@Controller('users')
export class UsersController {
  private readonly logger = new Logger(UsersController.name);

  constructor(private readonly usersService: UsersService) {}

  /**
   * Fetch paginated list of users
   * @param page The page number to retrieve
   * @param limit The number of users per page
   * @returns A paginated response containing user data
   */
  @Get()
  async findAll(
    @Query('page', new DefaultValuePipe(DEFAULT_PAGE), ParseIntPipe)
    page: number,
    @Query('limit', new DefaultValuePipe(DEFAULT_LIMIT), ParseIntPipe)
    limit: number,
  ): Promise<PaginatedResponse<UserDto>> {
    this.logger.log(`Fetching users - page: ${page}, limit: ${limit}`);
    return this.usersService.findAll(page, limit);
  }

  /**
   * Fetch a single user by ID
   *   @param id The ID of the user to retrieve
   *   @returns The user data
   */
  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number): Promise<UserDto> {
    this.logger.log(`Fetching user with ID: ${id}`);
    return this.usersService.findOne(id);
  }

  /**
   * Create a new user
   * @param createUserDto The data for the new user
   * @returns The created user data
   */
  @Post()
  @UsePipes(new ZodValidationPipe(createUserSchema))
  async create(@Body() createUserDto: CreateUserDto): Promise<UserDto> {
    this.logger.log(
      `Creating new user with data: ${JSON.stringify(createUserDto)}`,
    );
    return this.usersService.create(createUserDto);
  }
}
